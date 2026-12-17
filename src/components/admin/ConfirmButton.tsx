'use client';

/** دکمه ارسال فرم با پیام تأیید — برای عملیات حساس (انتشار، حذف، آرشیو) */
export default function ConfirmButton({
  message,
  className,
  name,
  value,
  disabled,
  children,
}: {
  message: string;
  className?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={disabled}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
