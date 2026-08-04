import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * Confirmación de la última acción de gestión. Desaparece a los seis segundos
 * o cuando la persona la cierra.
 */
export function FlashMessage() {
    const { flash } = usePage<SharedData>().props;
    const message = flash?.success;
    const [visible, setVisible] = useState(Boolean(message));

    useEffect(() => {
        setVisible(Boolean(message));

        if (!message) {
            return;
        }

        const timer = setTimeout(() => setVisible(false), 6000);

        return () => clearTimeout(timer);
    }, [message]);

    if (!message || !visible) {
        return null;
    }

    return (
        <div role="status" className="border-primary/30 bg-primary/10 text-foreground flex items-start gap-2 rounded-md border px-3 py-2 text-sm">
            <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
            <p className="flex-1">{message}</p>
            <button
                type="button"
                onClick={() => setVisible(false)}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded focus-visible:ring-2 focus-visible:outline-none"
                aria-label="Cerrar aviso"
            >
                <X className="size-4" />
            </button>
        </div>
    );
}
