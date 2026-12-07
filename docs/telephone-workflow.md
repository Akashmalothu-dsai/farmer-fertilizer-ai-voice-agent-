# Farmer Telephone Workflow & IVR State Machine

All critical inputs use DTMF keypad digits (`0`–`9`, `#` optional submit). Both the browser Telephone Simulator and Exotel webhook/WebSocket adapters execute this exact state machine via `CallOrchestratorService`.

## Call States
1. `LANGUAGE_SELECTION`:
   - Greeting: *"Welcome to the Farmer Fertilizer Booking Service. Press 1 for Telugu. Press 2 for English. Press 3 for Hindi."*
   - Checks caller number against `registry_farmers`.
   - Unregistered / inactive -> `CALL_ENDED` with rejection prompt.
   - Missing caller number -> `MANUAL_MOBILE_OR_REG_INPUT`.
   - Multiple farmer records on same mobile -> after language, transitions to `SELECT_FARMER_RECORD` (enter Farmer Registration ID via keypad) before OTP, revealing zero private data beforehand.
   - Single active farmer -> `OTP_VERIFICATION`.
2. `OTP_VERIFICATION`:
   - Development mock OTP (`123456` when `APP_ENV=development` and `OTP_MODE=mock`) is logged and surfaced in dev simulator metadata.
   - Validates OTP (max 3 attempts). On success -> retrieves lands -> `LAND_SELECTION`.
3. `LAND_SELECTION`:
   - Reads farmer's registered land parcels (`Press 1 for Survey Number ...`).
   - Validates land ownership -> checks `CropDeclarationService` for current season.
   - If declaration exists -> `CROP_CONFIRM_OR_CORRECT` (*"Your selected land has [Crop] recorded for this agricultural season. Press 1 to continue with existing crop. Press 2 to update crop information."*).
   - If no declaration exists -> `CROP_DECLARATION` (*"Which crop have you cultivated on Survey Number ...? Press 1 for Paddy..."*).
4. `CROP_DECLARATION` / `CROP_CONFIRM_OR_CORRECT`:
   - Saves initial declaration or creates correction preserving `crop_declaration_history`.
   - Moves to `FERTILIZER_SELECTION`.
5. `FERTILIZER_SELECTION`:
   - Prompts configured fertilizers (`Press 1 for Urea, Press 2 for DAP, Press 3 for MOP`).
   - Checks `BookingRestrictionService` (15-day rule across entire farmer registration) and `FertilizerEligibilityService` (remaining bags for selected land/crop/season/fertilizer).
   - If 15-day restricted -> speaks unlock date in `Asia/Kolkata` and ends call safely.
   - If remaining == 0 -> informs farmer and offers to pick another fertilizer or end call.
   - Otherwise -> `QUANTITY_INPUT`.
6. `QUANTITY_INPUT`:
   - Farmer enters number of bags via keypad (e.g. `5` or `10`).
   - Validates positive integer, `<= remaining_bags`, and checks `DealerAssignmentService` for an eligible dealer within radius with sufficient `available_stock`.
   - Moves to `BOOKING_CONFIRMATION`.
7. `BOOKING_CONFIRMATION`:
   - Reads full summary: land, crop, fertilizer, quantity, assigned dealer name & distance.
   - *"Press 1 to confirm. Press 2 to cancel."*
   - `1` -> Executes atomic `BookingService.create_booking()` + `NotificationService.dispatch_booking_notifications()` -> reads final confirmation with actual booking ID, dealer, bags -> `CALL_COMPLETED`.
   - `2` -> Cancels flow without creating a booking -> `CALL_ENDED`.
