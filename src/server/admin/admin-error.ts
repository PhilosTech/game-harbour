export class AdminError extends Error {
  constructor(
    message: string,
    public code: "NOT_FOUND" | "ALREADY_DECIDED",
  ) {
    super(message);
    this.name = "AdminError";
  }
}
