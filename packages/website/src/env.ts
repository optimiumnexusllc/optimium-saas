import brand from '../../../brand.json';

const url = (name: string, fallback: string) => (process.env[name] || fallback).replace(/\/$/, '');

export const APP_URL = url('APP_URL', 'http://localhost:3000');
export const SITE_URL = url('SITE_URL', 'http://localhost:4321');
export const BRAND = brand;
