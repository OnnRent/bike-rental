const MSG91_FLOW_URL = "https://control.msg91.com/api/v5/flow/";
const MSG91_WHATSAPP_URL = "https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/";

// Gated on MSG91_ENABLED so having MSG91_AUTH_KEY in .env early (e.g. while
// DLT/template approval is still pending) doesn't make the app try to send
// real SMS and fail. Flip MSG91_ENABLED=true once the template IDs are in
// place too — both authController and bookingNotifications key off this one
// function, so no other code needs to change to go live later.
function isMsg91Configured() {
  return process.env.MSG91_ENABLED === "true" && Boolean(process.env.MSG91_AUTH_KEY);
}

// Separate flag from SMS on purpose — OTP stays SMS-only for now (untouched
// per the current OTP-disabled posture), but booking confirmation/
// cancellation/pickup-reminder messages can go out over WhatsApp once a
// WABA number + Meta-approved templates are live. Requires its own env:
// MSG91_WHATSAPP_ENABLED, MSG91_AUTH_KEY, MSG91_WHATSAPP_INTEGRATED_NUMBER,
// MSG91_WHATSAPP_NAMESPACE.
function isMsg91WhatsAppConfigured() {
  return (
    process.env.MSG91_WHATSAPP_ENABLED === "true" &&
    Boolean(process.env.MSG91_AUTH_KEY) &&
    Boolean(process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER) &&
    Boolean(process.env.MSG91_WHATSAPP_NAMESPACE)
  );
}

// Sends a DLT-approved template SMS via MSG91's Flow API. `variables` keys
// must exactly match the variable names configured for `templateId` on the
// MSG91/DLT dashboard (e.g. { OTP: "482193" } for a template body of
// "Your OTP is ##OTP##").
async function sendTemplateSms({ phone, templateId, variables }) {
  if (!process.env.MSG91_AUTH_KEY) {
    throw new Error("MSG91_AUTH_KEY is not configured");
  }
  if (!templateId) {
    throw new Error("MSG91 template id is not configured");
  }

  const response = await fetch(MSG91_FLOW_URL, {
    method: "POST",
    headers: {
      authkey: process.env.MSG91_AUTH_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      template_id: templateId,
      short_url: "0",
      recipients: [
        {
          mobiles: `91${phone}`,
          ...variables,
        },
      ],
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || data?.type === "error") {
    throw new Error(`MSG91 send failed: ${data?.message || response.statusText}`);
  }
  return data;
}

function sendOtpSms(phone, otp) {
  return sendTemplateSms({
    phone,
    templateId: process.env.MSG91_OTP_TEMPLATE_ID,
    variables: { OTP: otp },
  });
}

function sendBookingConfirmationSms(phone, variables) {
  return sendTemplateSms({
    phone,
    templateId: process.env.MSG91_BOOKING_TEMPLATE_ID,
    variables,
  });
}

// Sends a Meta-approved WhatsApp template message via MSG91's WhatsApp API.
// `components` keys (body_1, header_1, ...) must exactly match the
// placeholders configured for `templateName` on the MSG91 WhatsApp
// dashboard — same "must match the template" contract as sendTemplateSms,
// just a different provider surface (WhatsApp Business, not DLT/SMS).
// Payload shape confirmed directly from MSG91's own "Code {JSON}" sample for
// our approved "confirmed" template (2026-09-23) — endpoint host/path and the
// header_1 document shape (flat filename/value, not nested) both differed
// from the original guess and are fixed to match the real sample exactly.
async function sendWhatsAppTemplate({ phone, templateName, components, documentLink, documentFilename }) {
  if (!process.env.MSG91_AUTH_KEY) {
    throw new Error("MSG91_AUTH_KEY is not configured");
  }
  if (!process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER || !process.env.MSG91_WHATSAPP_NAMESPACE) {
    throw new Error("MSG91 WhatsApp integrated number/namespace is not configured");
  }
  if (!templateName) {
    throw new Error("MSG91 WhatsApp template name is not configured");
  }

  const finalComponents = { ...components };
  if (documentLink) {
    finalComponents.header_1 = { type: "document", filename: documentFilename || "document.pdf", value: documentLink };
  }

  const response = await fetch(MSG91_WHATSAPP_URL, {
    method: "POST",
    headers: { authkey: process.env.MSG91_AUTH_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      integrated_number: process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER,
      content_type: "template",
      payload: {
        messaging_product: "whatsapp",
        type: "template",
        template: {
          name: templateName,
          language: { code: "en", policy: "deterministic" },
          namespace: process.env.MSG91_WHATSAPP_NAMESPACE,
          to_and_components: [{ to: [`91${phone}`], components: finalComponents }],
        },
      },
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || data?.type === "error") {
    throw new Error(`MSG91 WhatsApp send failed: ${data?.message || response.statusText}`);
  }
  return data;
}

function sendBookingConfirmationWhatsApp(phone, { bodyVariables, documentLink, documentFilename }) {
  return sendWhatsAppTemplate({
    phone,
    templateName: process.env.MSG91_WA_BOOKING_CONFIRMED_TEMPLATE,
    components: bodyVariables,
    documentLink,
    documentFilename,
  });
}

function sendBookingCancellationWhatsApp(phone, { bodyVariables, documentLink, documentFilename }) {
  return sendWhatsAppTemplate({
    phone,
    templateName: process.env.MSG91_WA_BOOKING_CANCELLED_TEMPLATE,
    components: bodyVariables,
    documentLink,
    documentFilename,
  });
}

function sendPickupReminderWhatsApp(phone, { bodyVariables }) {
  return sendWhatsAppTemplate({
    phone,
    templateName: process.env.MSG91_WA_PICKUP_REMINDER_TEMPLATE,
    components: bodyVariables,
  });
}

module.exports = {
  isMsg91Configured,
  isMsg91WhatsAppConfigured,
  sendTemplateSms,
  sendOtpSms,
  sendBookingConfirmationSms,
  sendBookingConfirmationWhatsApp,
  sendBookingCancellationWhatsApp,
  sendPickupReminderWhatsApp,
};
