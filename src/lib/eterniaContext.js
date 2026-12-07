let currentContext = null;
const listeners = new Set();

export function getEterniaPageContext() {
  return currentContext ? { ...currentContext } : null;
}

export function subscribeEterniaPageContext(listener) {
  listeners.add(listener);
  listener(getEterniaPageContext());
  return () => listeners.delete(listener);
}

export function setEterniaPageContext(context) {
  currentContext = context;
  listeners.forEach((listener) => listener(context ? { ...context } : null));
}

export function notifyEterniaWidgetState() {}

export function initializeEterniaPageContext() {
  setEterniaPageContext({
    pageId: "user-saara-tab",
    pageTitle: "Saara AI Companion",
    feature: "Wellbeing Companion",
    section: "Voice Chat",
    availableActions: ["talk to peer listener", "book expert session"],
  });
  return () => setEterniaPageContext(null);
}