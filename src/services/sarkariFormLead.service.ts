import mongoose from 'mongoose';
import { SarkariFormLead } from '../models/SarkariFormLead';
import type { SarkariFormLeadCreate, SarkariFormLeadListQuery } from '../validators/sarkariFormLead.validator';

function mapLead(lead: {
  _id: mongoose.Types.ObjectId;
  jobSlug: string;
  jobTitle: string;
  candidateId?: mongoose.Types.ObjectId | null;
  name: string;
  phone: string;
  email?: string | null;
  channel?: string | null;
  cafeId?: mongoose.Types.ObjectId | null;
  cafeName?: string | null;
  cafePhone?: string | null;
  createdAt: Date;
}) {
  return {
    id: lead._id.toString(),
    jobSlug: lead.jobSlug,
    jobTitle: lead.jobTitle,
    candidateId: lead.candidateId ? lead.candidateId.toString() : null,
    name: lead.name,
    phone: lead.phone,
    email: lead.email?.trim() ? lead.email.trim() : null,
    channel: lead.channel || 'request',
    cafeId: lead.cafeId ? lead.cafeId.toString() : null,
    cafeName: lead.cafeName?.trim() ? lead.cafeName.trim() : null,
    cafePhone: lead.cafePhone?.trim() ? lead.cafePhone.trim() : null,
    createdAt: lead.createdAt.toISOString(),
  };
}

export class SarkariFormLeadService {
  async create(input: SarkariFormLeadCreate) {
    const lead = await SarkariFormLead.create({
      jobSlug: input.jobSlug,
      jobTitle: input.jobTitle,
      candidateId:
        input.candidateId && mongoose.Types.ObjectId.isValid(input.candidateId)
          ? new mongoose.Types.ObjectId(input.candidateId)
          : null,
      name: input.name,
      phone: input.phone,
      email: input.email?.trim() || '',
    });

    return mapLead(lead);
  }

  async list(query: SarkariFormLeadListQuery) {
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      SarkariFormLead.find().sort({ createdAt: -1 }).skip(skip).limit(query.limit),
      SarkariFormLead.countDocuments(),
    ]);

    return {
      leads: items.map(mapLead),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }
}

export const sarkariFormLeadService = new SarkariFormLeadService();
