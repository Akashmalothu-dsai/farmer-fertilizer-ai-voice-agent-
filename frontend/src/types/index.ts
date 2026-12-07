export type RoleName = "SUPER_ADMIN" | "DEPARTMENT_ADMIN" | "DEALER" | "OPERATOR";

export interface UserSummary {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: RoleName;
  dealer_id: number | null;
  is_active: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserSummary;
}

export interface Farmer {
  id: number;
  farmer_registration_id: string;
  full_name: string;
  mobile_number: string;
  village: string;
  mandal: string;
  district: string;
  status: string;
  registration_date: string;
}

export interface LandHistory {
  id: number;
  land_parcel_id: number;
  previous_crop: string;
  agricultural_season: string;
  record_date: string;
  source: string;
}

export interface LandParcel {
  id: number;
  farmer_id: number;
  survey_number: string;
  acreage: string | number;
  village: string;
  latitude: number;
  longitude: number;
  soil_type?: string | null;
  irrigation_type?: string | null;
  history_records: LandHistory[];
}

export interface CropCatalog {
  id: number;
  code: string;
  name_en: string;
  name_te: string;
  name_hi: string;
  dtmf_option: number;
  is_active: boolean;
}

export interface Season {
  id: number;
  code: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export interface CropDeclaration {
  id: number;
  farmer_id: number;
  land_parcel_id: number;
  season_id: number;
  crop_id: number;
  declared_at: string;
  source: string;
  version: number;
  crop?: CropCatalog | null;
  season?: Season | null;
  history: Array<{
    id: number;
    version: number;
    action: string;
    source: string;
    recorded_at: string;
    crop?: CropCatalog | null;
  }>;
}

export interface FertilizerProduct {
  id: number;
  code: string;
  name: string;
  unit: string;
  bag_weight_kg: string | number;
  dtmf_option: number;
  is_active: boolean;
}

export interface EligibilityPolicy {
  id: number;
  policy_version: string;
  crop_id: number;
  crop_name: string;
  season_id: number;
  season_code: string;
  fertilizer_id: number;
  fertilizer_name: string;
  bags_per_acre: number;
  max_bags_per_parcel: number | null;
  is_illustrative: boolean;
  description?: string | null;
  is_active: boolean;
}

export interface Dealer {
  id: number;
  dealer_code: string;
  shop_name: string;
  contact_name: string;
  mobile_number: string;
  address: string;
  village: string;
  district: string;
  latitude: number;
  longitude: number;
  service_radius_km: number;
  is_active: boolean;
}

export interface DealerInventory {
  id: number;
  dealer_id: number;
  fertilizer_id: number;
  total_stock: number;
  reserved_stock: number;
  available_stock: number;
  updated_at: string;
  fertilizer?: FertilizerProduct | null;
}

export interface NotificationItem {
  id: number;
  booking_id: number;
  recipient_type: string;
  recipient_mobile: string;
  channel: string;
  message_text: string;
  status: string;
  provider_message_id?: string | null;
  retry_count: number;
  last_error?: string | null;
  created_at: string;
  sent_at?: string | null;
}

export interface Booking {
  id: number;
  booking_reference: string;
  idempotency_key: string;
  farmer_id: number;
  land_parcel_id: number;
  crop_declaration_id: number;
  season_id: number;
  fertilizer_id: number;
  quantity_bags: number;
  dealer_id: number;
  status: string;
  booked_at: string;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  farmer_name?: string | null;
  dealer_name?: string | null;
  fertilizer_name?: string | null;
  survey_number?: string | null;
  notifications: NotificationItem[];
}

export interface TranscriptEntry {
  speaker: "AGENT" | "FARMER";
  text: string;
  digits?: string | null;
  state: string;
  timestamp: string;
}

export interface CallSessionState {
  id: number;
  call_sid: string;
  channel: string;
  caller_mobile?: string | null;
  language: string;
  state: string;
  status: string;
  prompt_text: string;
  voice_mode: string;
  audio_base64?: string | null;
  otp_verified: boolean;
  otp_attempts?: number;
  dev_otp_hint?: string | null;
  authenticated_farmer_id?: number | null;
  selected_land_id?: number | null;
  selected_crop_id?: number | null;
  selected_fertilizer_id?: number | null;
  requested_quantity?: number | null;
  assigned_dealer_id?: number | null;
  booking_id?: number | null;
  context_json: Record<string, any>;
  transcript_json: TranscriptEntry[];
  started_at: string;
  ended_at?: string | null;
}

export interface DashboardStats {
  total_farmers: number;
  active_farmers: number;
  total_land_parcels: number;
  total_bookings: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  failed_bookings: number;
  total_bags_booked: number;
  total_available_stock: number;
  pending_notifications: number;
  dealer_workload: Array<{
    dealer_id: number;
    dealer_code: string;
    shop_name: string;
    district: string;
    confirmed_bookings: number;
    bags_booked: number;
    available_stock: number;
    is_active: boolean;
  }>;
  integration_modes: {
    app_env: string;
    timezone: string;
    telephony_mode: string;
    voice_mode: string;
    sms_mode: string;
    otp_mode: string;
  };
}
