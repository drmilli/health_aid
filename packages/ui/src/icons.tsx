import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};
const icon = (paths: ReactNode) =>
  function Icon(props: IconProps) {
    return <svg {...base} {...props}>{paths}</svg>;
  };

export const HomeIcon = icon(<><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19v-8.5Z" /></>);
export const SearchIcon = icon(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>);
export const CalendarIcon = icon(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>);
export const SparklesIcon = icon(<><path d="M10 4l1.6 4.4L16 10l-4.4 1.6L10 16l-1.6-4.4L4 10l4.4-1.6L10 4Z" /><path d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14Z" /></>);
/** Health Aid assistant: a speech bubble with a medical cross. */
export const AssistantIcon = icon(<><path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v9a1.5 1.5 0 0 1-1.5 1.5h-8.5L6 21v-3.5H5A1.5 1.5 0 0 1 3.5 16V7A1.5 1.5 0 0 1 5 5.5Z" /><path d="M12 8.75v5.5M9.25 11.5h5.5" /></>);
export const FolderIcon = icon(<><path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z" /></>);
export const WalletIcon = icon(<><rect x="3.5" y="6" width="17" height="13" rx="3" /><path d="M16.5 12.5h.01M3.5 9.5h17" /></>);
export const UsersIcon = icon(<><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 19.5c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5M16 5.5a3.5 3.5 0 0 1 0 6.5M18.5 14.8c1.6.7 2.6 2.3 3 4.7" /></>);
export const HelpIcon = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6M12 17h.01" /></>);
export const UserIcon = icon(<><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5" /></>);
export const BellIcon = icon(<><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15l1.5-2Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>);
export const ChevronLeft = icon(<path d="m14.5 5.5-6.5 6.5 6.5 6.5" />);
export const ChevronRight = icon(<path d="m9.5 5.5 6.5 6.5-6.5 6.5" />);
export const ChevronDown = icon(<path d="m5.5 9.5 6.5 6.5 6.5-6.5" />);
export const ArrowUpRight = icon(<path d="M7 17 17 7M8.5 7H17v8.5" />);
export const ArrowRight = icon(<path d="M5 12h14M13 6l6 6-6 6" />);
export const SendIcon = icon(<path d="M4.5 11.5 20 4.5l-5.5 15.5-3-6.5-7-2Z" />);
export const StarIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
    <path fill="currentColor" d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z" />
  </svg>
);
export const MapPinIcon = icon(<><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>);
export const ClockIcon = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>);
export const VideoIcon = icon(<><rect x="3" y="6.5" width="12.5" height="11" rx="2.5" /><path d="m15.5 10.5 5.5-3v9l-5.5-3" /></>);
export const CheckIcon = icon(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const ShieldCheck = icon(<><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>);
export const FilterIcon = icon(<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>);
export const LogoutIcon = icon(<><path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3M10 16.5 5.5 12 10 7.5M5.5 12h10" /></>);
export const AlertIcon = icon(<><path d="M12 3.5 21 19.5H3L12 3.5Z" /><path d="M12 10v4M12 17h.01" /></>);
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />);
export const LockIcon = icon(<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5v-3a4 4 0 0 1 8 0v3" /></>);
export const KeyIcon = icon(<><circle cx="8" cy="15" r="4" /><path d="m10.8 12.2 8.7-8.7M17 6l2.5 2.5M14.5 8.5 17 11" /></>);
export const ReceiptIcon = icon(<><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17Z" /><path d="M9 8h6M9 12h6" /></>);
export const MoreIcon = icon(<><circle cx="12" cy="5.5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="18.5" r="1" /></>);
export const PillIcon = icon(<><rect x="3.5" y="8.25" width="17" height="7.5" rx="3.75" transform="rotate(-45 12 12)" /><path d="m9.35 9.35 5.3 5.3" /></>);
export const FlaskIcon = icon(<><path d="M9.5 3.5h5M10.5 3.5v5.5L5 18.5a1.5 1.5 0 0 0 1.3 2.2h11.4a1.5 1.5 0 0 0 1.3-2.2L13.5 9V3.5" /><path d="M7.5 14.5h9" /></>);
export const CartIcon = icon(<><path d="M3.5 4.5h2l2.2 10.5h10l2-7.5H7" /><circle cx="9.5" cy="19" r="1.3" /><circle cx="16.5" cy="19" r="1.3" /></>);
export const PackageIcon = icon(<><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="M4 7.5 12 12l8-4.5M12 12v9" /></>);
export const HeartIcon = icon(<path d="M12 19.5s-7.5-4.5-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.5-7.5 10-7.5 10Z" />);
export const MapIcon = icon(<><path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5l-6-2Z" /><path d="M9 4.5v13M15 6.5v13" /></>);
export const ListIcon = icon(<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12M4 6.5h.01M4 12h.01M4 17.5h.01" />);
export const UploadIcon = icon(<><path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" /><path d="M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></>);
export const DownloadIcon = icon(<><path d="M12 4.5v11M7.5 11 12 15.5l4.5-4.5" /><path d="M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></>);
export const FileIcon = icon(<><path d="M6.5 3.5h7l4 4v12a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5 19.5v-14.5a1.5 1.5 0 0 1 1.5-1.5Z" /><path d="M13.5 3.5v4h4M8.5 13h7M8.5 16.5h5" /></>);
export const MicIcon = icon(<><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" /></>);
export const MicOffIcon = icon(<><path d="M15 10V6.5a3 3 0 0 0-5.6-1.5M9 9v2.5a3 3 0 0 0 4.6 2.5M5.5 11.5a6.5 6.5 0 0 0 10.6 5M18.5 11.5c0 .9-.2 1.8-.5 2.6M12 18v2.5M4 4l16 16" /></>);
export const CameraIcon = icon(<><rect x="3" y="6.5" width="12.5" height="11" rx="2.5" /><path d="m15.5 10.5 5.5-3v9l-5.5-3" /></>);
export const CameraOffIcon = icon(<><path d="M15.5 13v2a2.5 2.5 0 0 1-2.5 2.5H5.5A2.5 2.5 0 0 1 3 15V9a2.5 2.5 0 0 1 2.5-2.5M10 6.5h3A2.5 2.5 0 0 1 15.5 9v1.5l5.5-3v9M3.5 3.5l17 17" /></>);
export const PhoneIcon = icon(<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z" />);
export const PhoneOffIcon = icon(<><path d="M3.5 13.5c4.7-4.7 12.3-4.7 17 0l-2 2.5-3.5-1.5V12a10 10 0 0 0-6 0v2.5L5.5 16l-2-2.5Z" /></>);
export const GlobeIcon = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.3 2.5 3.5 5.3 3.5 8.5s-1.2 6-3.5 8.5c-2.3-2.5-3.5-5.3-3.5-8.5s1.2-6 3.5-8.5Z" /></>);
export const EyeOffIcon = icon(<><path d="M4 4l16 16M10.5 6.1A8.7 8.7 0 0 1 12 6c5 0 8.5 6 8.5 6a14 14 0 0 1-2.4 3M6.6 6.6C4.6 8 3.5 12 3.5 12s3.5 6 8.5 6a8 8 0 0 0 4.4-1.4M10 10a2.8 2.8 0 0 0 4 4" /></>);
export const TrashIcon = icon(<><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></>);
export const BuildingIcon = icon(<><rect x="4.5" y="3.5" width="15" height="17" rx="1.5" /><path d="M9 20.5v-3.5h6v3.5M12 7v4M10 9h4" /></>);
export const ChatIcon = icon(<path d="M4.5 6a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H10l-4.5 3.5v-3.5h0a1 1 0 0 1-1-1V6Z" />);
export const TruckIcon = icon(<><path d="M2.5 6.5h11v9.5h-11zM13.5 10h4l3 3v3h-7" /><circle cx="6.5" cy="17.5" r="1.7" /><circle cx="17" cy="17.5" r="1.7" /></>);
export const ShareIcon = icon(<><circle cx="17.5" cy="5.5" r="2.5" /><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="18.5" r="2.5" /><path d="m8.7 10.8 6.6-4M8.7 13.2l6.6 4" /></>);
export const ChartIcon = icon(<path d="M4 19.5h16M6.5 16l4-5 3.5 3 5-7" />);
export const SyringeIcon = icon(<><path d="m14.5 4.5 5 5M17 7l-9.5 9.5-3 .5.5-3L14.5 4.5M10 9l2 2M8 11l2 2M3.5 20.5l2-2" /></>);
export const BookIcon = icon(<><path d="M4.5 5a1.5 1.5 0 0 1 1.5-1.5h12.5v15H6A1.5 1.5 0 0 0 4.5 20V5Z" /><path d="M4.5 20A1.5 1.5 0 0 0 6 21.5h12.5v-3" /></>);
export const StethoscopeIcon = icon(<><path d="M6 3.5v5a4 4 0 0 0 8 0v-5M10 12.5v2a5 5 0 0 0 10 0V13" /><circle cx="20" cy="11" r="2" /></>);
export const MinusIcon = icon(<path d="M5 12h14" />);
export const XIcon = icon(<path d="M6 6l12 12M18 6 6 18" />);
export const InfoIcon = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8h.01" /></>);
export const RefreshIcon = icon(<><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" /></>);
