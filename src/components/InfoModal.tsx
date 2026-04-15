interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InfoModal({ isOpen, onClose }: InfoModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-800 p-6 shadow-2xl sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h2 className="mb-6 text-2xl font-bold text-white">
          🔐 ¿Cómo funciona el algoritmo?
        </h2>

        <div className="space-y-5 text-sm leading-relaxed text-slate-300">
          <section>
            <h3 className="mb-2 text-lg font-semibold text-cyan-400">
              1. Combinación de entradas
            </h3>
            <p>
              Tu texto personalizado y tu clave maestra se combinan junto con un <strong className="text-white">salt interno</strong> fijo 
              en la aplicación. Esto añade entropía adicional incluso si tus entradas son simples.
            </p>
          </section>

          <section>
            <h3 className="mb-2 text-lg font-semibold text-cyan-400">
              2. Derivación con PBKDF2
            </h3>
            <p>
              Usamos <strong className="text-white">PBKDF2</strong> (Password-Based Key Derivation Function 2) con 
              <strong className="text-white"> 600,000 iteraciones</strong> y SHA-256 como función hash subyacente. 
              Esto cumple con las <strong className="text-white">recomendaciones de OWASP 2023</strong> y hace que los 
              ataques de fuerza bruta sean extremadamente costosos computacionalmente.
            </p>
          </section>

          <section>
            <h3 className="mb-2 text-lg font-semibold text-cyan-400">
              3. Hash adicional SHA-256
            </h3>
            <p>
              Los bits derivados pasan por una ronda adicional de SHA-256 para mezcla extra y 
              para desacoplar la salida final del estado interno de PBKDF2.
            </p>
          </section>

          <section>
            <h3 className="mb-2 text-lg font-semibold text-cyan-400">
              4. Mapeo a caracteres
            </h3>
            <p>
              Los bytes resultantes se mapean al conjunto de caracteres seleccionado usando 
              operaciones de módulo con dos bytes combinados para <strong className="text-white">reducir el sesgo</strong>. 
              Luego se verifica que la contraseña incluya al menos un carácter de cada tipo requerido.
            </p>
          </section>

          <section>
            <h3 className="mb-2 text-lg font-semibold text-cyan-400">
              5. Propiedades de seguridad
            </h3>
            <ul className="ml-4 list-disc space-y-1">
              <li><strong className="text-white">Determinístico:</strong> mismos inputs = misma contraseña siempre</li>
              <li><strong className="text-white">No reversible:</strong> imposible recuperar la clave maestra desde la contraseña</li>
              <li><strong className="text-white">Resistente a fuerza bruta:</strong> 600K iteraciones de PBKDF2</li>
              <li><strong className="text-white">Basado en estándares:</strong> Web Crypto API (SubtleCrypto)</li>
              <li><strong className="text-white">Sin almacenamiento:</strong> nada se guarda ni se transmite</li>
            </ul>
          </section>

          <div className="rounded-xl border border-emerald-800/50 bg-emerald-900/20 p-4">
            <p className="text-emerald-300">
              <strong>💡 Consejo:</strong> Usa una clave maestra fuerte y única que solo tú conozcas. 
              La seguridad de todas tus contraseñas derivadas depende de ella.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
