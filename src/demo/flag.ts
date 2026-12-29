/** True only in the Thulas Demo app (EXPO_PUBLIC_VARIANT=demo at build time): a pretend scale, no Bluetooth. */
export const DEMO_APP = process.env.EXPO_PUBLIC_VARIANT === 'demo';
