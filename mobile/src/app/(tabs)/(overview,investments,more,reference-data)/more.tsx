import { SettingsScreen } from '@/features/settings/settings-screen';

/** M13: on a phone, More shows the settings directly (#756). */
export default function MoreRoute() {
  return <SettingsScreen titleKey="nav.more" />;
}
