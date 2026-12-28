import { beforeEach, vi } from "vitest";

/** Stands in for Resend, so the tests never send an email. */
const sendEmail = vi.hoisted(() => vi.fn());

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendEmail };
  },
}));

beforeEach(() => {
  sendEmail.mockReset();
  sendEmail.mockResolvedValue({ data: { id: "test" }, error: null });
});

export { sendEmail };
