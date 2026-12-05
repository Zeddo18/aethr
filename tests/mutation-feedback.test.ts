import { expect, it, vi } from "vitest";
import type { FormEvent } from "react";
import type { FormState } from "../app/actions";
import { useMutationForm } from "../components/mutation-feedback";

const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock("react", async importOriginal => ({
  ...await importOriginal<typeof import("react")>(),
  useRef: (current: unknown) => ({ current }),
  useContext: () => notify,
  useActionState: (submit: (state: FormState, data: FormData) => Promise<FormState>) =>
    [undefined, (data: FormData) => submit(undefined, data), false],
}));

it("blocks a second submit immediately, unlocks after failure, and only announces confirmed success", async () => {
  let finish: (result: FormState) => void = () => {};
  const submit = vi.fn(() => new Promise<FormState>(resolve => { finish = resolve; }));
  const saved = vi.fn();
  const form = useMutationForm(submit, saved, true);
  const data = new FormData();
  async function click() {
    const preventDefault = vi.fn();
    form.onSubmit({ preventDefault } as unknown as FormEvent<HTMLFormElement>);
    if (!preventDefault.mock.calls.length) return form.action(data);
  }

  const first = click();
  await click();
  expect(submit).toHaveBeenCalledOnce();
  finish({ error: "Save failed." });
  await first;
  expect(notify).not.toHaveBeenCalled();
  expect(saved).not.toHaveBeenCalled();

  const retry = click();
  expect(submit).toHaveBeenCalledTimes(2);
  finish({ message: "Saved." });
  await retry;
  expect(notify).toHaveBeenCalledWith("Saved.");
  expect(saved).toHaveBeenCalledOnce();
});
