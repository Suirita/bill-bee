import { clearE2eData } from "./database";

export default async function globalSetup() {
  await clearE2eData();
}
