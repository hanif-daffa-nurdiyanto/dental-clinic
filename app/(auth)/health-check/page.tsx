import { HealthCheckScreen } from "@/modules/auth";
import { OnboardingPage } from "@/modules/auth/server-ui";

const HealthCheckPage = () => <OnboardingPage step="health"><HealthCheckScreen /></OnboardingPage>;

export default HealthCheckPage;
