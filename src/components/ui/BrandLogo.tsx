import { PROFILE } from '../../lib/portfolioData';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-[20px] w-[43px]',
  md: 'h-[26px] w-[56px]',
  lg: 'h-[48px] w-[103px]',
};

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={PROFILE.logoPath}
        alt="Anthony Okpuruka logo"
        draggable={false}
        className="h-full w-auto max-w-none -translate-y-[8.3%] scale-[1.48] object-contain"
      />
    </span>
  );
}
