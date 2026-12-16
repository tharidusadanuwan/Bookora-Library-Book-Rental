import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";



interface AuthModalProps {
  children: ReactNode;
  title: string;
}

export const AuthModal = ({
  children,
  title,
}: AuthModalProps) => {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const closeModal = () => {
    navigate("/", { replace: true });
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    dialog?.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        closeModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
      className="
        fixed inset-0 m-auto
        w-[calc(100%-2rem)] max-w-[900px]
        max-h-[90dvh] overflow-y-auto
        rounded-2xl border-0 bg-white p-0
        shadow-2xl
        backdrop:bg-[#071f23]/65
        backdrop:backdrop-blur-sm
      "
    >
      <div className="relative grid min-h-[520px] md:grid-cols-[45%_55%]">

        {/* Left Image */}
        <div className="relative hidden overflow-hidden bg-[#0e4b53] md:block">
          <img
  src="/assets/log_register_img.jpg"
  alt="Bookora library"
  className="absolute inset-0 h-full w-full object-cover"
/>
        </div>

        {/* Right Form */}
        <div className="relative flex flex-col justify-center px-7 py-12 sm:px-12">

          {/* Close Button */}
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close authentication popup"
            className="
              absolute right-4 top-4
              rounded-full p-2
              text-[#0e4b53]
              transition-colors
              hover:bg-[#c4d7d1]/40
            "
          >
            <X className="h-6 w-6" />
          </button>

          {children}
        </div>
      </div>
    </dialog>,
    document.body,
  );
};