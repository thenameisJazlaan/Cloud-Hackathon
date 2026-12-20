import { z } from "zod";

export const workloadSchema = z.object({
  name: z
    .string()
    .trim()
    .max(120, "Scenario name must be 120 characters or fewer")
    .optional(),
  users: z
    .number({ invalid_type_error: "Users must be a number" })
    .finite("Users must be finite")
    .int("Users must be a whole number")
    .min(1, "Users must be at least 1")
    .max(1_000_000, "Users cannot exceed 1,000,000"),
  trafficCurve: z
    .array(
      z
        .number({ invalid_type_error: "Traffic values must be numbers" })
        .finite("Traffic values must be finite")
        .min(0, "Traffic req/s cannot be negative")
        .max(100_000, "Single-hour traffic cannot exceed 100,000 req/s")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly values (hours 0 to 23)"),
  storageGb: z
    .number({ invalid_type_error: "Storage must be a number" })
    .finite()
    .min(0, "Storage GB cannot be negative")
    .max(1_000_000, "Storage GB cannot exceed 1,000,000"),
  dataOutGb: z
    .number({ invalid_type_error: "Data transfer out must be a number" })
    .finite()
    .min(0, "Data-out GB cannot be negative")
    .max(1_000_000, "Data-out GB cannot exceed 1,000,000"),
  osControlNeeded: z.boolean({
    invalid_type_error: "osControlNeeded must be true or false",
  }),
  dataOnCampus: z.boolean({
    invalid_type_error: "dataOnCampus must be true or false",
  }),
  sharedWithInstitutions: z.boolean().optional().default(false),
  preferredVmSize: z
    .enum(["auto", "small", "medium", "large"])
    .optional()
    .default("auto"),
});

export const saveScenarioSchema = workloadSchema.extend({
  name: z
    .string({ required_error: "Please give this scenario a name" })
    .trim()
    .min(2, "Scenario name must be at least 2 characters")
    .max(120, "Scenario name must be 120 characters or fewer"),
});

export const parseWorkloadPromptSchema = z.object({
  prompt: z
    .string({ required_error: "Please describe your workload" })
    .trim()
    .min(5, "Description is too short")
    .max(1000, "Description must be 1000 characters or fewer"),
});

export type ValidatedWorkloadInput = z.infer<typeof workloadSchema>;
