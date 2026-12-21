interface PageIconProps {
  icon: string;
  ratio?: '1:1' | '4:3' | '3:4' | '16:9';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function isImageIcon(icon: string): boolean {
  return (
    icon.startsWith('/media/') ||
    icon.startsWith('http://') ||
    icon.startsWith('https://') ||
    icon.startsWith('data:image/')
  );
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', { emoji: string; imgH: string }> = {
  xs: { emoji: 'text-sm leading-none', imgH: 'h-4' },
  sm: { emoji: 'text-base leading-none', imgH: 'h-5' },
  md: { emoji: 'text-xl leading-none', imgH: 'h-7' },
  lg: { emoji: 'text-4xl leading-none', imgH: 'h-14 sm:h-16' },
};

const RATIO_CLASSES: Record<'1:1' | '4:3' | '3:4' | '16:9', string> = {
  '1:1': 'aspect-square',
  '4:3': 'aspect-[4/3]',
  '3:4': 'aspect-[3/4]',
  '16:9': 'aspect-video',
};

export function PageIcon({
  icon,
  ratio = '1:1',
  size = 'sm',
  className = '',
}: PageIconProps) {
  const s = SIZE_CLASSES[size];

  if (isImageIcon(icon)) {
    return (
      <img
        src={icon}
        alt="Page icon"
        className={`${s.imgH} ${RATIO_CLASSES[ratio]} object-cover rounded-md shrink-0 border border-line ${className}`}
      />
    );
  }

  return (
    <span className={`${s.emoji} shrink-0 ${className}`} aria-hidden="true">
      {icon || '📓'}
    </span>
  );
}
