import { CheckCircle2 } from "lucide-react";

const Page = async () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="text-center space-y-3">
        <CheckCircle2 className="mx-auto h-16 w-16 text-green-600" />
        <div className="text-4xl font-semibold">Thank you!</div>
        <div className="text-base text-muted-foreground">
          Your response has been submitted.
        </div>
      </div>
    </div>
  );
};

export default Page;
