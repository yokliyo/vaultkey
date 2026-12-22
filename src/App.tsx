import PasswordGenerator from "./components/PasswordGenerator";
import { VERSION } from "./lib/crypto";

export default function App() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-zinc-950 p-4 sm:p-8">
      <PasswordGenerator />
      <p className="pointer-events-none fixed inset-x-0 bottom-3 text-center font-mono text-xs text-zinc-500">
        VaultKey {VERSION}
      </p>
    </div>
  );
}
