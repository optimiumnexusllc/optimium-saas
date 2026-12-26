"""
Sends a request to a URL chosen by a customer without giving them access to the internal network.

The host name is resolved once, every address must be public, and the connection goes to that very address, so a
DNS answer that changes between the check and the request has no effect. Redirects are not followed.
"""

import http.client
import ipaddress
import socket
import ssl
from urllib.parse import urlsplit

from django.conf import settings

TIMEOUT_SECONDS = 10


class UnsafeUrlError(ValueError):
    pass


def _is_public(address: str) -> bool:
    ip = ipaddress.ip_address(address.split("%")[0])
    if ip.version == 6:
        embedded = ip.ipv4_mapped or ip.sixtofour
        if embedded:
            return _is_public(str(embedded))
        if ip in ipaddress.ip_network("64:ff9b::/96"):
            return _is_public(str(ipaddress.ip_address(int(ip) & 0xFFFFFFFF)))
    return ip.is_global and not ip.is_multicast


def parse_url(url: str):
    try:
        parts = urlsplit(url)
        port = parts.port
    except ValueError as error:
        raise UnsafeUrlError("The URL is not valid.") from error
    allowed_schemes = ("https", "http") if settings.WEBHOOKS_ALLOW_PRIVATE_NETWORK else ("https",)
    if parts.scheme not in allowed_schemes:
        raise UnsafeUrlError("The URL must start with https://.")
    if not parts.hostname:
        raise UnsafeUrlError("The URL is not valid.")
    if parts.username or parts.password:
        raise UnsafeUrlError("The URL must not contain credentials.")
    return parts, port or (443 if parts.scheme == "https" else 80)


def resolve(host: str, port: int) -> str:
    try:
        addresses = {info[4][0] for info in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)}
    except (OSError, UnicodeError) as error:
        raise UnsafeUrlError("The host name cannot be resolved.") from error
    if not settings.WEBHOOKS_ALLOW_PRIVATE_NETWORK and not all(_is_public(address) for address in addresses):
        raise UnsafeUrlError("The URL must point to a public address.")
    # IPv4 first: containers often have no IPv6 route
    return sorted(addresses, key=lambda address: ":" in address)[0]


def post(url: str, body: bytes, headers: dict) -> int:
    """POST to the URL and return the response status. Raises UnsafeUrlError, OSError or HTTPException."""
    parts, port = parse_url(url)
    address = resolve(parts.hostname, port)

    sock = socket.create_connection((address, port), timeout=TIMEOUT_SECONDS)
    try:
        if parts.scheme == "https":
            sock = ssl.create_default_context().wrap_socket(sock, server_hostname=parts.hostname)
        connection = http.client.HTTPConnection(parts.hostname, port, timeout=TIMEOUT_SECONDS)
        connection.sock = sock
        path = (parts.path or "/") + (f"?{parts.query}" if parts.query else "")
        default_port = 443 if parts.scheme == "https" else 80
        host = f"[{parts.hostname}]" if ":" in parts.hostname else parts.hostname
        host_header = host if port == default_port else f"{host}:{port}"
        connection.request("POST", path, body=body, headers={"Host": host_header, **headers})
        return connection.getresponse().status
    finally:
        sock.close()
