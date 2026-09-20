import { Icon } from "./Icon";

const STEPS = [
  { key: "user", label: "User Details" },
  { key: "otp", label: "OTP Verification" },
  { key: "payment", label: "Payment" },
];

export function WalkInStepper({ active }) {
  const activeIndex = STEPS.findIndex((s) => s.key === active);
  return (
    <div className="wk-stepper">
      {STEPS.map((s, i) => {
        const state = i < activeIndex ? "done" : i === activeIndex ? "active" : "upcoming";
        return (
          <div className={`wk-stepper__step wk-stepper__step--${state}`} key={s.key}>
            <span className="wk-stepper__badge">{state === "done" ? <Icon name="check" size={14} color="#004C1D" /> : i + 1}</span>
            <div className="wk-stepper__text">
              <span className="wk-stepper__num">Step {i + 1}</span>
              <span className="wk-stepper__label">{s.label}</span>
            </div>
            {i < STEPS.length - 1 && <span className="wk-stepper__connector" />}
          </div>
        );
      })}
    </div>
  );
}
