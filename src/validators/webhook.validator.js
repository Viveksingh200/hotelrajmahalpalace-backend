import * as yup from "yup";

export const otaEmailWebhookSchema = yup.object({
  from: yup.string().trim().required("Sender address is required"),
  to: yup.string().trim().optional(),
  subject: yup.string().trim().required("Email subject is required"),
  text: yup.string().trim().required("Email body text is required"),
  messageId: yup.string().trim().optional(),
});
