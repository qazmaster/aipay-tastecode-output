import {
  createWhatsAppInquiryUrl,
  normalizeProcessStep,
  validateContact,
} from "./site-state.mjs";

const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-button]");
const menu = document.querySelector("[data-menu]");
const contactName = document.querySelector("#name");
const compactNavigation = window.matchMedia("(max-width: 767px)");

function syncMenuForViewport() {
  if (!menuButton || !menu) return;
  if (compactNavigation.matches) {
    menu.hidden = menuButton.getAttribute("aria-expanded") !== "true";
    return;
  }
  menu.hidden = false;
  menuButton.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
}

syncMenuForViewport();
compactNavigation.addEventListener("change", syncMenuForViewport);

function closeMenu({ restoreFocus = false } = {}) {
  if (!menuButton || !menu) return;
  menuButton.setAttribute("aria-expanded", "false");
  menu.hidden = true;
  document.body.classList.remove("menu-open");
  if (restoreFocus) menuButton.focus();
}

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menu.hidden = isOpen;
  document.body.classList.toggle("menu-open", !isOpen);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") {
    closeMenu({ restoreFocus: true });
  }
});

menu?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => closeMenu());
});

document.querySelectorAll('a[href="#contact"]').forEach((link) => {
  link.addEventListener("click", () => {
    window.setTimeout(() => contactName?.focus({ preventScroll: true }), 450);
  });
});

function updateHeader() {
  header?.classList.toggle("is-scrolled", window.scrollY > 24);
}

updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

const revealTargets = document.querySelectorAll("[data-reveal]");
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  revealTargets.forEach((target) => target.classList.add("is-visible"));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.28 },
  );
  revealTargets.forEach((target) => observer.observe(target));
}

const stepButtons = [...document.querySelectorAll("[data-step]")];
const stepPanels = [...document.querySelectorAll("[data-step-panel]")];
const stepList = document.querySelector(".step-list");
const stepStage = document.querySelector(".step-stage");
const compactProcess = window.matchMedia("(max-width: 767px)");

function syncProcessLayout() {
  if (!stepList || !stepStage) return;
  if (compactProcess.matches) {
    stepList.removeAttribute("role");
    stepList.removeAttribute("aria-label");
    stepList.removeAttribute("aria-orientation");
    stepButtons.forEach((button, index) => {
      button.removeAttribute("role");
      button.removeAttribute("aria-selected");
      button.tabIndex = 0;
      const panel = stepPanels[index];
      panel.setAttribute("role", "region");
      button.insertAdjacentElement("afterend", panel);
    });
    stepStage.hidden = true;
    return;
  }

  stepStage.hidden = false;
  stepList.setAttribute("role", "tablist");
  stepList.setAttribute("aria-label", "Шаги подготовки");
  stepList.setAttribute("aria-orientation", innerWidth >= 1200 ? "vertical" : "horizontal");
  stepButtons.forEach((button) => button.setAttribute("role", "tab"));
  stepPanels.forEach((panel) => {
    panel.setAttribute("role", "tabpanel");
    stepStage.append(panel);
  });
}

function selectStep(requestedStep, { focus = false } = {}) {
  const step = normalizeProcessStep(requestedStep);
  stepButtons.forEach((button) => {
    const selected = button.dataset.step === step;
    if (compactProcess.matches) {
      button.setAttribute("aria-expanded", String(selected));
      button.removeAttribute("aria-selected");
      button.tabIndex = 0;
    } else {
      button.setAttribute("aria-selected", String(selected));
      button.removeAttribute("aria-expanded");
      button.tabIndex = selected ? 0 : -1;
    }
    button.classList.toggle("is-active", selected);
    if (selected && focus) button.focus();
  });
  stepPanels.forEach((panel) => {
    panel.hidden = panel.dataset.stepPanel !== step;
  });
}

stepButtons.forEach((button, index) => {
  button.addEventListener("click", () => selectStep(button.dataset.step));
  button.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"].includes(event.key)) {
      return;
    }
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex = (index + 1) % stepButtons.length;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") nextIndex = (index - 1 + stepButtons.length) % stepButtons.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = stepButtons.length - 1;
    selectStep(stepButtons[nextIndex].dataset.step, { focus: true });
  });
});

syncProcessLayout();
selectStep("task");
compactProcess.addEventListener("change", () => {
  const activeStep = stepButtons.find((button) => button.classList.contains("is-active"))?.dataset.step;
  syncProcessLayout();
  selectStep(activeStep);
});

const form = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");
const contactFallback = document.querySelector("#contact-fallback");

function setFieldError(fieldName, message) {
  const field = form?.elements.namedItem(fieldName);
  const error = document.querySelector(`#${fieldName}-error`);
  if (!(field instanceof HTMLElement) || !error) return;
  field.setAttribute("aria-invalid", String(Boolean(message)));
  error.textContent = message ?? "";
}

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const values = {
    name: String(formData.get("name") ?? ""),
    company: String(formData.get("company") ?? ""),
    email: String(formData.get("email") ?? ""),
    task: String(formData.get("task") ?? ""),
  };
  const errors = validateContact(values);

  ["name", "company", "email", "task"].forEach((fieldName) => {
    setFieldError(fieldName, errors[fieldName]);
  });

  const firstInvalid = Object.keys(errors)[0];
  if (firstInvalid) {
    formStatus.textContent = "Проверьте отмеченные поля и отправьте запрос снова.";
    form.elements.namedItem(firstInvalid)?.focus();
    contactFallback.hidden = true;
    return;
  }

  const url = createWhatsAppInquiryUrl(values);
  contactFallback.href = url;
  contactFallback.hidden = false;
  formStatus.textContent = "WhatsApp открыт. Проверьте подготовленное сообщение и отправьте его команде AiPay.";
  window.open(url, "_blank", "noopener,noreferrer");
});
