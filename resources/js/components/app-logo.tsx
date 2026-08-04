import AppLogoIcon from './app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="text-card-yellow flex aspect-square size-8 items-center justify-center">
                <AppLogoIcon className="size-7" />
            </div>
            <div className="ml-1 grid flex-1 text-left">
                <span className="font-display truncate text-lg leading-none font-bold tracking-wide uppercase">
                    Futbol<span className="text-card-yellow">Pro</span>
                </span>
                <span className="text-[10px] leading-tight tracking-[0.14em] uppercase opacity-60">Gestión de torneos</span>
            </div>
        </>
    );
}
