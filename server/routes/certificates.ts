import type { RequestHandler } from "express";
import { z } from "zod";
import type { CertificateRecord } from "@shared/api";

const issuedCertificates = new Map<string, CertificateRecord>();

const issueSchema = z.object({
  credentialId: z.string().trim().min(4).max(100),
  courseId: z.string().trim().min(1).max(100),
  courseTitle: z.string().trim().min(1).max(200),
  recipientName: z.string().trim().min(1).max(120),
  issuedAt: z.string().optional(),
});

export const handleIssueCertificate: RequestHandler = (req, res) => {
  const parsed = issueSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid certificate payload" });
  }

  const record: CertificateRecord = {
    credentialId: parsed.data.credentialId,
    courseId: parsed.data.courseId,
    courseTitle: parsed.data.courseTitle,
    recipientName: parsed.data.recipientName,
    issuedAt: parsed.data.issuedAt || new Date().toISOString(),
  };

  issuedCertificates.set(record.credentialId.toUpperCase(), record);
  return res.status(201).json(record);
};

export const handleVerifyCertificate: RequestHandler = (req, res) => {
  const credentialId = (req.params.credentialId || "").trim().toUpperCase();
  if (!credentialId) {
    return res.status(400).json({ error: "Credential ID is required" });
  }

  const record = issuedCertificates.get(credentialId);
  if (!record) {
    return res.status(404).json({
      verified: false,
      error: "Credential ID not found on server registry",
    });
  }

  return res.json({
    verified: true,
    certificate: record,
  });
};
