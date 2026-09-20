const MSG91_FLOW_URL = "https://control.msg91.com/api/v5/flow/";

// Gated on MSG91_ENABLED so having MSG91_AUTH_KEY in .env early (e.g. while
// DLT/template approval is still pending) doesn't make the app try to send
// real SMS and fail. Flip MSG91_ENABLED=true once the template IDs are in
// place too — both authController and bookingNotifications key off this one
// function, so no other code needs to change to go live later.
function isMsg91Configured() {
  return process.env.MSG91_ENABLED === "true" && Boolean(process.env.MSG91_AUTH_KEY);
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

module.exports = { isMsg91Configured, sendTemplateSms, sendOtpSms, sendBookingConfirmationSms };
