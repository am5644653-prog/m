interface SchutzLogoProps {
  className?: string;
}

export function SchutzLogo({ className = 'w-full h-full' }: SchutzLogoProps) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}assets/aistudio/72143991_466634027286081_7144043103161155584_n_1695e0e7.jpg`}
      alt="شعار مدرسة شودس الأمريكية"
      className={`${className} object-contain`}
    />
  );
}
