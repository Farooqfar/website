import { z } from "zod";
import { ENQUIRY_TOPICS } from "@/lib/store/types";

// Request bodies for the site's forms, shared by the API routes (which
// validate) and the browser (which shows the same field errors early).

const name = z.string().trim().min(2, "Enter your name").max(80);
const email = z.email("Enter a valid email address").max(254).transform((v) => v.toLowerCase());
const phone = z
  .string()
  .trim()
  .max(30)
  .regex(/^[+()\d\s-]*$/, "Use digits, spaces and + only")
  .optional();
const optionalText = (max: number) => z.string().trim().max(max).optional();
// Honeypot: hidden from people, so it must stay empty
const website = z.string().max(0).optional();

export const enquirySchema = z
  .object({
    topic: z.enum(ENQUIRY_TOPICS),
    name,
    email,
    company: optionalText(120),
    phone,
    product: optionalText(120),
    message: z.string().trim().min(10, "Tell us a little more (10 characters or more)").max(3000),
    details: z.record(z.string().max(40), z.string().max(300)).optional(),
    consent: z.literal(true, "Tick to let us reply to you"),
    website,
  })
  .strict();
export type EnquiryInput = z.input<typeof enquirySchema>;

const password = z
  .string()
  .min(10, "Use 10 characters or more")
  .max(128)
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Use letters and at least one number");

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1, "Enter your password").max(128),
    // Which door the customer came in: the B2B login only admits trade accounts
    portal: z.enum(["retail", "trade"]).default("retail"),
    remember: z.boolean().optional(),
  })
  .strict();
export type LoginInput = z.input<typeof loginSchema>;

export const registerSchema = z
  .object({
    accountType: z.enum(["retail", "trade"]),
    name,
    email,
    password,
    company: optionalText(120),
    vatNumber: z
      .string()
      .trim()
      .toUpperCase()
      .max(20)
      .regex(/^[A-Z0-9 ]*$/, "Use letters and digits only")
      .optional(),
    phone,
    businessType: optionalText(80),
    marketing: z.boolean().optional(),
    terms: z.literal(true, "Accept the terms to create an account"),
    website,
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.accountType === "trade" && !v.company) {
      ctx.addIssue({ code: "custom", path: ["company"], message: "Enter your company name" });
    }
  });
export type RegisterInput = z.input<typeof registerSchema>;

export const forgotSchema = z.object({ email, portal: z.enum(["retail", "trade"]).default("retail") }).strict();
export const resetSchema = z.object({ token: z.string().min(10).max(100), password }).strict();

export const addressSchema = z
  .object({
    name,
    company: optionalText(120),
    line1: z.string().trim().min(3, "Enter the first line of the address").max(120),
    line2: optionalText(120),
    city: z.string().trim().min(2, "Enter the town or city").max(80),
    region: optionalText(80),
    postcode: z.string().trim().min(2, "Enter the postcode").max(16),
    country: z.string().length(2, "Choose a country"),
    phone,
  })
  .strict();

export const checkoutSchema = z
  .object({
    email,
    marketing: z.boolean().optional(),
    shipping: addressSchema,
    billingSame: z.boolean(),
    billing: addressSchema.optional(),
    rateId: z.string().max(40),
    payment: z.enum(["card", "paypal", "apple_pay", "google_pay", "bank_transfer", "account"]),
    coupon: z.string().trim().toUpperCase().max(30).optional(),
    poNumber: optionalText(40),
    notes: optionalText(500),
    terms: z.literal(true, "Accept the terms of sale to place your order"),
    website,
  })
  .strict()
  .superRefine((v, ctx) => {
    if (!v.billingSame && !v.billing) {
      ctx.addIssue({ code: "custom", path: ["billing", "line1"], message: "Enter the billing address" });
    }
  });
export type CheckoutInput = z.input<typeof checkoutSchema>;

export const totalsSchema = z
  .object({
    country: z.string().length(2),
    rateId: z.string().max(40).optional(),
    coupon: z.string().trim().toUpperCase().max(30).optional(),
    // Lets a first-order code be checked before the order is placed
    email: z.email().max(254).optional(),
  })
  .strict();

export const trackSchema = z
  .object({
    order: z.string().trim().toUpperCase().regex(/^AN-\d{4,7}$/, "Order numbers look like AN-10482"),
    email,
  })
  .strict();

export const quickOrderSchema = z
  .object({
    lines: z
      .array(z.object({ sku: z.string().trim().min(2).max(60), quantity: z.number().int().min(1).max(100_000) }).strict())
      .min(1, "Add at least one line")
      .max(50),
  })
  .strict();

export const accountSchema = z
  .object({
    name: name.optional(),
    phone,
    company: optionalText(120),
    marketing: z.boolean().optional(),
    address: addressSchema.optional(),
  })
  .strict();
