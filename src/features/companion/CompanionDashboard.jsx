import { useMizuAuth } from "../auth/AuthContext";
import MizuTab from "../../pages/UserPages/MizuTab";

export default function CompanionDashboard() {
  const { user } = useMizuAuth();
  return <MizuTab user={user} />;
}
