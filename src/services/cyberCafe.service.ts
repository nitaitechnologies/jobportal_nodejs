import mongoose from 'mongoose';
import { HTTP_STATUS } from '../constants';
import { CyberCafe } from '../models/CyberCafe';
import { SarkariFormLead } from '../models/SarkariFormLead';
import { AppError } from '../utils/AppError';
import type { CyberCafeCreate, CyberCafeUpdate, PartnerClick } from '../validators/cyberCafe.validator';

function digits(phone: string) {
  const raw = phone.replace(/\D/g, '');
  if (raw.length === 10) return `91${raw}`;
  return raw;
}

function mapCafe(cafe: {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  owner?: string;
  city?: string;
  area?: string;
  isActive: boolean;
  clickLimit: number;
  clickCount: number;
  createdAt: Date;
}) {
  const full = cafe.clickCount >= cafe.clickLimit;
  return {
    id: cafe._id.toString(),
    name: cafe.name,
    phone: cafe.phone,
    owner: cafe.owner?.trim() || '',
    city: cafe.city?.trim() || '',
    area: cafe.area?.trim() || '',
    phoneTel: cafe.phone.replace(/\D/g, ''),
    whatsappDigits: digits(cafe.phone),
    isActive: cafe.isActive,
    clickLimit: cafe.clickLimit,
    clickCount: cafe.clickCount,
    remaining: Math.max(0, cafe.clickLimit - cafe.clickCount),
    status: !cafe.isActive ? 'paused' : full ? 'full' : 'receiving',
    createdAt: cafe.createdAt.toISOString(),
  };
}

export class CyberCafeService {
  async list() {
    const items = await CyberCafe.find().sort({ createdAt: 1 });
    return { cafes: items.map((item) => mapCafe(item)) };
  }

  async create(input: CyberCafeCreate) {
    const cafe = await CyberCafe.create({
      name: input.name,
      phone: input.phone,
      owner: input.owner ?? '',
      city: input.city ?? '',
      area: input.area ?? '',
      clickLimit: input.clickLimit ?? 10,
      clickCount: 0,
      isActive: true,
    });
    return mapCafe(cafe);
  }

  async update(id: string, input: CyberCafeUpdate) {
    const cafe = await CyberCafe.findByIdAndUpdate(id, { $set: input }, { new: true });
    if (!cafe) throw new AppError('Cyber cafe not found', HTTP_STATUS.NOT_FOUND);
    return mapCafe(cafe);
  }

  async remove(id: string) {
    const cafe = await CyberCafe.findByIdAndDelete(id);
    if (!cafe) throw new AppError('Cyber cafe not found', HTTP_STATUS.NOT_FOUND);
    return { id };
  }

  /** Next cafe in add-order that still has clicks left. Does not increment. */
  async current() {
    const cafe = await CyberCafe.findOne({
      isActive: true,
      $expr: { $lt: ['$clickCount', '$clickLimit'] },
    }).sort({ createdAt: 1 });

    if (!cafe) return { cafe: null };
    return { cafe: mapCafe(cafe) };
  }

  /**
   * One Call or WhatsApp click goes to the current cafe.
   * After clickLimit clicks, the next cafe added by admin starts receiving.
   */
  async recordClick(input: PartnerClick) {
    const cafe = await CyberCafe.findOneAndUpdate(
      {
        isActive: true,
        $expr: { $lt: ['$clickCount', '$clickLimit'] },
      },
      { $inc: { clickCount: 1 } },
      { sort: { createdAt: 1 }, new: true },
    );

    if (!cafe) {
      throw new AppError('No cyber cafe is available right now', HTTP_STATUS.NOT_FOUND);
    }

    await SarkariFormLead.create({
      jobSlug: input.jobSlug,
      jobTitle: input.jobTitle,
      candidateId:
        input.candidateId && mongoose.Types.ObjectId.isValid(input.candidateId)
          ? new mongoose.Types.ObjectId(input.candidateId)
          : null,
      name: input.name,
      phone: input.phone,
      email: input.email?.trim() || '',
      channel: input.channel,
      cafeId: cafe._id,
      cafeName: cafe.name,
      cafePhone: cafe.phone,
    });

    const mapped = mapCafe(cafe);
    const text = encodeURIComponent(
      `Hi, I need help filling the online form for ${input.jobTitle}. My name is ${input.name}, phone ${input.phone}.`,
    );

    return {
      cafe: mapped,
      channel: input.channel,
      telHref: `tel:${mapped.phoneTel}`,
      whatsappHref: `https://wa.me/${mapped.whatsappDigits}?text=${text}`,
    };
  }
}

export const cyberCafeService = new CyberCafeService();
