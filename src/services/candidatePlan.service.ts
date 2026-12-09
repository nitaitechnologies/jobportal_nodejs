import { randomUUID } from 'crypto';
import { HTTP_STATUS } from '../constants';
import { defaultCandidatePlans } from '../data/candidatePlans';
import { candidateProfileService } from './candidateProfile.service';
import { AppError } from '../utils/AppError';
import type { CandidatePlanCheckoutInput } from '../validators/candidatePlan.validator';

export class CandidatePlanService {
  listPublic() {
    const plans = defaultCandidatePlans()
      .filter((plan) => plan.status === 'active')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return { plans, count: plans.length };
  }

  async checkout(userId: string, input: CandidatePlanCheckoutInput) {
    const plan = defaultCandidatePlans().find(
      (item) => item.id === input.planId && item.status === 'active',
    );
    if (!plan) {
      throw new AppError('Plan not found or not active', HTTP_STATUS.NOT_FOUND);
    }
    const variant = plan.variants.find((item) => item.id === input.variantId);
    if (!variant) {
      throw new AppError('Variant not found', HTTP_STATUS.BAD_REQUEST);
    }

    let amount = variant.price;
    const code = input.promoCode?.trim().toUpperCase();
    if (code && plan.promoCode && code === plan.promoCode && plan.promoPercent) {
      amount = Math.max(1, Math.round(amount * (1 - plan.promoPercent / 100)));
    }
    const coinsUsed = Math.max(0, Math.round(input.coinsUsed ?? 0));
    // 1000 coins = ₹100 → ₹1 per 10 coins
    const coinDiscountInr = Math.floor((coinsUsed * 100) / 1000);
    const payable = Math.max(0, amount - coinDiscountInr);
    const orderId = `ord-${randomUUID().slice(0, 10)}`;

    let fulfillment: Record<string, unknown> | null = null;
    if (plan.kind === 'boost') {
      fulfillment = await candidateProfileService.activateDemoBoost(
        userId,
        variant.months || 1,
        plan.name,
        0,
        {
          purchaseId: orderId,
          variantLabel: variant.label,
          amount: payable,
          coinsUsed,
        },
      );
    } else if (plan.kind === 'credits') {
      fulfillment = await candidateProfileService.purchaseBoostCredits(userId, {
        coins: variant.credits || 0,
        amount: payable,
        planName: plan.name,
        variantLabel: variant.label,
        purchaseId: orderId,
      });
    }

    return {
      order: {
        orderId,
        planId: plan.id,
        variantId: variant.id,
        planName: plan.name,
        variantLabel: variant.label,
        amount: payable,
        currency: 'INR',
        status: 'recorded',
        message:
          plan.kind === 'boost'
            ? 'Boost activated on your profile.'
            : plan.kind === 'credits'
              ? 'Credits added to your wallet.'
              : 'Order recorded. Live payment gateway can plug in here.',
      },
      fulfillment,
    };
  }
}

export const candidatePlanService = new CandidatePlanService();
