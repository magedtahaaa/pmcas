"use client";

import { useTransition, type FormEvent } from "react";

/**
 * Submit a form to an action without React's automatic form reset. With `<form action>`, React clears
 * uncontrolled fields after every submission, so a validation error would erase what the consultant
 * typed. Callers reset the form themselves after a successful save.
 */
export function useSubmitWithoutReset(action: (formData: FormData) => void | Promise<void>) {
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      await action(formData);
    });
  }

  return { onSubmit, pending };
}
