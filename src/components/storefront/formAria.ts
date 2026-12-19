"use client";

import { useEffect, type RefObject } from "react";

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function isFormControl(el: EventTarget | null): el is FormControl {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLSelectElement ||
    el instanceof HTMLTextAreaElement
  );
}

function getOrCreateAnnouncer(): HTMLElement {
  const existing = document.getElementById("solano-form-announcer");
  if (existing) return existing;
  const el = document.createElement("div");
  el.id = "solano-form-announcer";
  el.setAttribute("aria-live", "polite");
  el.className = "visually-hidden";
  document.body.append(el);
  return el;
}

function linkError(el: FormControl, shown: boolean): void {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute("aria-describedby") || "")
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
  else el.removeAttribute("aria-describedby");
}

function spokenText(node: HTMLElement): string {
  const copy = node.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
    n.replaceWith(`${n.getAttribute("aria-label")}: `);
  });
  return (copy.textContent || "").replace(/\s+/g, " ").trim();
}

/**
 * Syncs native :user-invalid styling with aria-invalid, dynamic aria-describedby,
 * and a polite live region, plus a .user-invalid-fallback class for older browsers.
 */
export function useFormAriaSync(formRef: RefObject<HTMLFormElement | null>, key?: string): void {
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const supportsUserInvalid =
      typeof CSS !== "undefined" && CSS.supports("selector(:user-invalid)");

    const announcer = getOrCreateAnnouncer();
    const flagged = new WeakSet<FormControl>();
    const announced = new WeakSet<FormControl>();
    const dirtyState = new WeakMap<FormControl, { interacted: boolean; blurred: boolean }>();

    let announceTimer: ReturnType<typeof setTimeout> | undefined;
    let announcedField: FormControl | null = null;

    const announceError = (el: FormControl) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const errorEl = document.getElementById(errorId);
      if (!errorEl) return;
      const labelEl = el.labels?.[0];
      const prefix = labelEl ? `${spokenText(labelEl)}: ` : "";
      if (announceTimer) clearTimeout(announceTimer);
      announcer.textContent = "";
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = prefix + spokenText(errorEl);
      }, 500);
    };

    const syncControl = (el: FormControl, shouldAnnounce = false) => {
      const invalid = supportsUserInvalid
        ? el.matches(":user-invalid")
        : el.classList.contains("user-invalid-fallback");

      if (invalid) {
        if (shouldAnnounce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          if (announceTimer) clearTimeout(announceTimer);
          announcer.textContent = "";
        }
      }
    };

    const updateFallback = (el: FormControl) => {
      const valid = el.validity.valid;
      el.classList.toggle("user-invalid-fallback", !valid);
    };

    form.querySelectorAll("input, select, textarea").forEach((node) => {
      if (isFormControl(node)) {
        node.setAttribute("aria-invalid", "false");
        linkError(node, false);
      }
    });

    const onBlur = (e: Event) => {
      if (!isFormControl(e.target)) return;
      if (!supportsUserInvalid) {
        const st = dirtyState.get(e.target) ?? { interacted: false, blurred: false };
        st.blurred = true;
        dirtyState.set(e.target, st);
        if (st.interacted) updateFallback(e.target);
      }
      syncControl(e.target, true);
    };

    const onInput = (e: Event) => {
      if (!isFormControl(e.target)) return;
      if (!supportsUserInvalid) {
        const st = dirtyState.get(e.target) ?? { interacted: false, blurred: false };
        st.interacted = true;
        dirtyState.set(e.target, st);
        if (st.blurred) updateFallback(e.target);
      }
      if (e.target.hasAttribute("aria-invalid")) {
        syncControl(e.target, false);
      }
    };

    const onChange = (e: Event) => {
      if (!isFormControl(e.target)) return;
      if (!supportsUserInvalid) {
        const st = dirtyState.get(e.target) ?? { interacted: false, blurred: false };
        st.interacted = true;
        dirtyState.set(e.target, st);
        if (st.blurred) updateFallback(e.target);
      }
      syncControl(e.target, true);
    };

    const onInvalid = (e: Event) => {
      if (!isFormControl(e.target)) return;
      if (!supportsUserInvalid) {
        dirtyState.set(e.target, { interacted: true, blurred: true });
        updateFallback(e.target);
      }
      announced.add(e.target);
      syncControl(e.target, false);
    };

    const onReset = () => {
      setTimeout(() => {
        form.querySelectorAll("input, select, textarea").forEach((node) => {
          if (isFormControl(node)) {
            dirtyState.delete(node);
            node.classList.remove("user-invalid-fallback");
            syncControl(node, false);
          }
        });
      });
    };

    form.addEventListener("blur", onBlur, true);
    form.addEventListener("input", onInput);
    form.addEventListener("change", onChange, true);
    form.addEventListener("invalid", onInvalid, true);
    form.addEventListener("reset", onReset, true);

    return () => {
      if (announceTimer) clearTimeout(announceTimer);
      form.removeEventListener("blur", onBlur, true);
      form.removeEventListener("input", onInput);
      form.removeEventListener("change", onChange, true);
      form.removeEventListener("invalid", onInvalid, true);
      form.removeEventListener("reset", onReset, true);
    };
  }, [formRef, key]);
}
