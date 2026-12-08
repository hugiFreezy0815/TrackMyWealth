import { Redirect } from 'expo-router';
import { tabHref } from '@/features/shell/tab-routes';
export default function LegacyExploreRoute() {
  return <Redirect href={tabHref('/overview')} />;
}
