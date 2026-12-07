# Database Schema

All timestamps are stored in UTC (`DateTime(timezone=True)`); user-facing dates (such as the 15-day restriction unlock date and booking date references) are calculated and displayed in `Asia/Kolkata`.

## Logical Group 1: Local Farmer Registry (Synthetic Government-Style Registry)
1. `registry_farmers`: `id`, `farmer_registration_id` (unique), `full_name`, `mobile_number` (normalized E.164/10-digit, indexed, non-unique option or flagged for multi-farmer test scenario via `shared_mobile_group`), `village`, `mandal`, `district`, `status` (`ACTIVE`, `INACTIVE`), `registration_date`, timestamps.
2. `registry_land_parcels`: `id`, `farmer_id` (FK -> `registry_farmers.id`), `survey_number`, `acreage`, `village`, `latitude`, `longitude`, `soil_type`, `irrigation_type`, timestamps. Unique `(farmer_id, survey_number)`.
3. `registry_land_history`: `id`, `land_parcel_id` (FK -> `registry_land_parcels.id`), `previous_crop`, `season_name`, `record_date`, `source` (`OFFICIAL_REGISTRY`), timestamps.

## Logical Group 2: Booking Application Tables
4. `crop_catalog`: `id`, `code` (unique), `name_en`, `name_te`, `name_hi`, `dtmf_option`, `is_active`.
5. `seasons`: `id`, `code` (unique, e.g. `KHARIF_2026`), `name`, `start_date`, `end_date`, `is_current`.
6. `crop_declarations`: `id`, `farmer_id`, `land_parcel_id`, `season_id`, `crop_id`, `declared_at`, `source` (`FARMER_DECLARED`), `version`, `call_session_id`. Unique constraint on `(farmer_id, land_parcel_id, season_id)`.
7. `crop_declaration_history`: Preserves every historical declaration and correction (`declaration_id`, `farmer_id`, `land_parcel_id`, `season_id`, `crop_id`, `version`, `source`, `action` (`INITIAL`/`CORRECTION`), `changed_at`, `call_session_id`).
8. `fertilizer_products`: `id`, `code` (unique), `name`, `unit` (`bag`), `bag_weight_kg`, `dtmf_option`, `is_active`.
9. `eligibility_policies`: `id`, `policy_version`, `crop_id`, `season_id`, `fertilizer_id`, `bags_per_acre`, `max_bags_per_parcel`, `is_illustrative` (true), `is_active`.
10. `eligibility_calculations`: `id`, `farmer_id`, `land_parcel_id`, `season_id`, `crop_id`, `fertilizer_id`, `policy_id`, `policy_version`, `acreage_used`, `eligible_bags`, `confirmed_booked_bags`, `remaining_bags`, `calculated_at`.
11. `dealers`: `id`, `dealer_code` (unique), `shop_name`, `contact_name`, `mobile_number`, `address`, `village`, `district`, `latitude`, `longitude`, `service_radius_km`, `is_active`.
12. `dealer_inventory`: `id`, `dealer_id`, `fertilizer_id`, `total_stock`, `reserved_stock`, `available_stock` (`total_stock - reserved_stock`), `updated_at`. Unique `(dealer_id, fertilizer_id)`.
13. `bookings`: `id`, `booking_reference` (unique, e.g., `FB-20261207-000125`), `idempotency_key` (unique), `farmer_id`, `land_parcel_id`, `crop_declaration_id`, `season_id`, `fertilizer_id`, `quantity_bags`, `dealer_id`, `eligibility_calculation_id`, `call_session_id`, `status` (`CONFIRMED`, `CANCELLED`, `FAILED`), `booked_at`, `cancelled_at`, `cancellation_reason`.
14. `call_sessions`: `id`, `call_sid` (unique), `channel` (`SIMULATOR`, `EXOTEL`), `caller_mobile`, `language` (`en`, `te`, `hi`), `state`, `status` (`ACTIVE`, `COMPLETED`, `FAILED`, `REJECTED`), `authenticated_farmer_id`, `selected_land_id`, `selected_crop_id`, `selected_fertilizer_id`, `requested_quantity`, `eligibility_calculation_id`, `assigned_dealer_id`, `booking_id`, `otp_verified`, `otp_attempts`, `context_json`, `transcript_json`, `started_at`, `ended_at`.
15. `notifications`: `id`, `booking_id`, `recipient_type` (`FARMER`, `DEALER`), `recipient_mobile`, `channel` (`SMS`), `message_text`, `status` (`PENDING`, `SENT`, `FAILED`), `provider_message_id`, `retry_count`, `last_error`, `created_at`, `sent_at`.
16. `notification_outbox`: `id`, `notification_id`, `recipient_type`, `recipient_mobile`, `message_text`, `mode` (`mock`, `exotel`), `status`, `payload_json`, `created_at`.
17. `roles`: `id`, `name` (`SUPER_ADMIN`, `DEPARTMENT_ADMIN`, `DEALER`, `OPERATOR`), `description`.
18. `users`: `id`, `username` (unique), `email` (unique), `full_name`, `hashed_password`, `role_id`, `dealer_id` (nullable FK -> `dealers.id`), `is_active`, `created_at`.
19. `audit_logs`: `id`, `actor_type`, `actor_id`, `action`, `entity_type`, `entity_id`, `details_json`, `created_at`.
