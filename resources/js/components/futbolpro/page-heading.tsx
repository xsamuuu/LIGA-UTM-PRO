import { cn } from '@/lib/utils';

interface PageHeadingProps {
    eyebrow?: string;
    title: string;
    description?: string;
    actions?: React.ReactNode;
    className?: string;
}

export function PageHeading({ eyebrow, title, description, actions, className }: PageHeadingProps) {
    return (
        <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
            <div className="min-w-0">
                {eyebrow && <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em] uppercase">{eyebrow}</p>}
                <h1 className="font-display mt-1 text-3xl leading-none font-bold tracking-tight uppercase sm:text-4xl">{title}</h1>
                {description && <p className="text-muted-foreground mt-2 max-w-2xl text-sm">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
