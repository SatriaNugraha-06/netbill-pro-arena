import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: '#151f36',
          border: '1px solid #2d4069',
          color: '#f1f5f9',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
