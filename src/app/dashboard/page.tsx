import { ensureUserExists } from "@/lib/users";

const Page = async () => {
  await ensureUserExists();
  return <div className="p-6">Dashboard</div>;
};

export default Page;
