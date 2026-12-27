import json
from dataclasses import dataclass
from pathlib import Path


@dataclass
class SubscriptionPlanPriceConfig:
    unit_amount: int
    currency: str
    recurring: dict


@dataclass
class SubscriptionPlanConfig:
    name: str
    initial_price: SubscriptionPlanPriceConfig


# The public website shows the prices of the same file, so that it never announces another price than Stripe charges
PLANS = json.loads((Path(__file__).parent / "plans.json").read_text())


def _load_plan(name: str) -> SubscriptionPlanConfig:
    plan = PLANS[name]
    return SubscriptionPlanConfig(
        name=name,
        initial_price=SubscriptionPlanPriceConfig(
            unit_amount=plan["unitAmount"], currency=plan["currency"], recurring={"interval": plan["interval"]}
        ),
    )


FREE_PLAN = _load_plan("free_plan")
MONTHLY_PLAN = _load_plan("monthly_plan")
YEARLY_PLAN = _load_plan("yearly_plan")

ALL_PLANS = [FREE_PLAN, MONTHLY_PLAN, YEARLY_PLAN]

# Permissions that need a paid plan. The website and useSubscriptionPlanDetails.hook.ts announce them: keep the three
# together. Without Stripe, or without a known plan, nothing is held back.
PAID_PERMISSIONS = {"developers.manage", "security.sso.manage", "security.logs.view", "security.logs.export"}
