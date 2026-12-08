import * as yup from "yup";

export const updateCallSchema = yup.object({
  callbackStatus: yup
    .string()
    .oneOf(["Needs callback", "Followed up", "Resolved"]),
  notes: yup.string().trim().max(500),
  summary: yup.string().trim().max(500),
});
