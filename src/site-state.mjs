const CONTACT_DESTINATION = "https://wa.me/77755227623";
const PROCESS_STEPS = new Set(["task", "requirements", "next"]);

export function validateContact(values) {
  const errors = {};
  const name = values.name?.trim() ?? "";
  const company = values.company?.trim() ?? "";
  const email = values.email?.trim() ?? "";
  const task = values.task?.trim() ?? "";

  if (!name) {
    errors.name = "Укажите имя, чтобы AiPay понимал, к кому обратиться.";
  }
  if (!company) {
    errors.company = "Укажите компанию, для которой вы обсуждаете подключение.";
  }
  if (!email) {
    errors.email = "Укажите рабочий email, чтобы команда могла ответить.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Проверьте рабочий email: в адресе должны быть имя, символ @ и домен.";
  }
  if (!task) {
    errors.task = "Опишите платёжную задачу, которую нужно обсудить.";
  }

  return errors;
}

export function createWhatsAppInquiryUrl(values) {
  const message = [
    "Здравствуйте! Хочу обсудить подключение AiPay.",
    `Имя: ${values.name.trim()}`,
    `Компания: ${values.company.trim()}`,
    `Рабочий email: ${values.email.trim()}`,
    `Задача: ${values.task.trim()}`,
  ].join("\n");

  const url = new URL(CONTACT_DESTINATION);
  url.searchParams.set("text", message);
  return url.toString();
}

export function normalizeProcessStep(step) {
  return PROCESS_STEPS.has(step) ? step : "task";
}
