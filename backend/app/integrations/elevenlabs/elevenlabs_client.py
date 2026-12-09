import base64
from dataclasses import dataclass
import threading
from typing import Any, Optional

import httpx

from app.core.config import get_settings
from app.core.logging import logger


@dataclass
class VoiceSynthesisResult:
    mode: str
    text: str
    language: str
    audio_base64: Optional[str] = None
    content_type: str = "audio/mpeg"


MULTILINGUAL_PROMPTS = {
    "en": {
        "welcome_language": (
            "Welcome to the Farmer Fertilizer Booking Service. "
            "Press 1 for Telugu. Press 2 for English. Press 3 for Hindi."
        ),
        "call_resumed": "Call session resumed.",
        "call_ended": "Call ended. Thank you for using the Farmer Fertilizer Booking Service.",
        "call_already_ended": "Call has ended.",
        "unregistered": (
            "Your mobile number is not linked to an active farmer registration. "
            "Please complete your registration through the authorized registration center."
        ),
        "inactive": (
            "Your farmer registration is currently inactive. "
            "Please contact your local agriculture office for reactivation."
        ),
        "ask_mobile": (
            "Your caller number was not detected. Please enter your 10-digit registered mobile number followed by hash."
        ),
        "ask_reg_id": (
            "Multiple farmer records are linked to this mobile number. "
            "Please enter the numeric suffix of your farmer registration ID followed by hash."
        ),
        "ask_otp": (
            "For verification, please enter the 6-digit OTP sent to your registered mobile number."
        ),
        "ask_otp_dev_hint": "{base_prompt} (Development Demo OTP: {otp})",
        "verification_missing": "Verification context missing. Ending call.",
        "invalid_otp": "Invalid OTP entered. Please try again.",
        "invalid_otp_remaining_many": (
            "Invalid OTP entered. You have {remaining} attempts remaining. Please try again."
        ),
        "invalid_otp_remaining_one": (
            "Invalid OTP entered. You have 1 attempt remaining. Please try again."
        ),
        "otp_locked": "Maximum OTP attempts exceeded. Ending the call for your security.",
        "no_lands": "No registered land parcels found for your farmer profile. Ending call.",
        "land_option": "Press {option} for Survey Number {survey_number} ({acreage} acres in {village}).",
        "land_selection_intro": (
            "OTP verified. Welcome {farmer_name}. "
            "You have {count} registered land parcel(s). {options_text}"
        ),
        "invalid_land": "Invalid land selection. Please press the number matching your Survey Number.",
        "crop_confirm": (
            "Your selected land has {crop_name} recorded for this agricultural season. "
            "Press 1 to continue with existing crop. Press 2 to update crop information."
        ),
        "crop_confirm_invalid": "Press 1 to continue with existing crop, or Press 2 to update crop information.",
        "crop_option": "Press {dtmf_option} for {crop_name}.",
        "ask_crop": "Which crop have you cultivated on Survey Number {survey_number} this season? {menu}",
        "invalid_crop_digit": "Invalid keypad digit. Please select a valid crop option.",
        "invalid_crop_option": "Invalid crop option. Please press a listed number.",
        "booking_restricted": (
            "You have already completed a fertilizer booking recently. "
            "Your next booking can be made on or after {next_date}."
        ),
        "fertilizer_option": "Press {dtmf_option} for {fertilizer_name}.",
        "ask_fertilizer": "Crop {crop_name} confirmed. Which fertilizer would you like to book? {menu}",
        "invalid_fertilizer_digit": "Invalid digit. Please press a valid fertilizer option.",
        "invalid_fertilizer_option": "Invalid fertilizer selection. Please try again.",
        "eligibility_unavailable": (
            "No eligibility configuration exists for this crop, season, and fertilizer. "
            "Please select another fertilizer or end the call."
        ),
        "eligibility_error_fallback": "{error_message} Please select another fertilizer or end the call.",
        "no_remaining_eligibility": (
            "For {fertilizer_name}, your eligible limit is {eligible_bags} bags and "
            "you have already booked {confirmed_booked_bags} bags, leaving 0 remaining bags. "
            "Please select another fertilizer."
        ),
        "ask_quantity": (
            "For {fertilizer_name}, your illustrative eligible quota is {eligible_bags} bags, "
            "already booked is {confirmed_booked_bags} bags, and remaining eligibility is {remaining_bags} bags. "
            "Please enter the number of bags you wish to book using the keypad."
        ),
        "invalid_quantity": "Please enter a valid positive number of bags.",
        "quantity_must_be_positive": "Quantity must be greater than zero. Please enter the number of bags.",
        "exceeds_eligibility": (
            "Requested {requested} bags exceeds remaining eligibility of {remaining} bags. "
            "Please enter a smaller quantity."
        ),
        "no_suitable_dealer": (
            "No eligible active dealer with sufficient stock found within service radius. "
            "Please enter a smaller quantity or end the call."
        ),
        "booking_validation_failed": "Validation failed. Please enter a smaller quantity.",
        "booking_summary": (
            "Booking summary: {quantity} bags of {fertilizer_name} "
            "for Survey Number {survey_number} ({crop_name}), assigned to dealer {dealer_name} "
            "({distance_km} km away). {confirm_prompt}"
        ),
        "book_confirm_prompt": "Press 1 to confirm. Press 2 to cancel.",
        "booking_cancelled": "Your booking request has been cancelled. Thank you for calling.",
        "booking_failed": "Unable to complete booking: {error_message}",
        "booking_final": (
            "Your fertilizer booking has been completed successfully. "
            "Your booking ID is {booking_ref}. "
            "Your assigned dealer is {dealer_name}. "
            "You have booked {quantity} bags. "
            "A confirmation message has been sent to your registered mobile number. Thank you."
        ),
    },
    "te": {
        "welcome_language": (
            "రైతు ఎరువుల బుకింగ్ సేవకు స్వాగతం. "
            "తెలుగు కోసం 1 నొక్కండి. ఇంగ్లీష్ కోసం 2 నొక్కండి. హిందీ కోసం 3 నొక్కండి."
        ),
        "call_resumed": "కాల్ మళ్లీ కొనసాగుతోంది.",
        "call_ended": "కాల్ ముగిసింది. రైతు ఎరువుల బుకింగ్ సేవను ఉపయోగించినందుకు ధన్యవాదాలు.",
        "call_already_ended": "కాల్ ఇప్పటికే ముగిసింది.",
        "unregistered": (
            "మీ మొబైల్ నంబర్ యాక్టివ్ రైతు నమోదుతో లింక్ చేయబడలేదు. "
            "దయచేసి అధికృత నమోదు కేంద్రం ద్వారా నమోదు పూర్తి చేయండి."
        ),
        "inactive": (
            "మీ రైతు నమోదు ప్రస్తుతం నిష్క్రియంగా ఉంది. దయచేసి మీ స్థానిక వ్యవసాయ కార్యాలయాన్ని సంప్రదించండి."
        ),
        "ask_mobile": "మీ మొబైల్ నంబర్ గుర్తించబడలేదు. దయచేసి 10 అంకెల నమోదిత మొబైల్ నంబర్ నమోదు చేసి హ్యాష్ నొక్కండి.",
        "ask_reg_id": "ఈ నంబర్‌కు ఒకటి కంటే ఎక్కువ రైతు ఖాతాలు ఉన్నాయి. దయచేసి మీ రైతు రిజిస్ట్రేషన్ ఐడి సంఖ్యను నమోదు చేయండి.",
        "ask_otp": "ధృవీకరణ కోసం మీ నమోదిత మొబైల్ నంబర్‌కు పంపిన 6 అంకెల ఓటీపీని నమోదు చేయండి.",
        "ask_otp_dev_hint": "{base_prompt} (డెవలప్‌మెంట్ డెమో ఓటీపీ: {otp})",
        "verification_missing": "ధృవీకరణ వివరాలు అందుబాటులో లేవు. కాల్ ముగించబడుతోంది.",
        "invalid_otp": "తప్పు ఓటీపీ నమోదైంది. దయచేసి మళ్లీ ప్రయత్నించండి.",
        "invalid_otp_remaining_many": (
            "తప్పు ఓటీపీ నమోదైంది. మీకు ఇంకా {remaining} అవకాశాలు మిగిలి ఉన్నాయి. దయచేసి మళ్లీ ప్రయత్నించండి."
        ),
        "invalid_otp_remaining_one": (
            "తప్పు ఓటీపీ నమోదైంది. మీకు ఇంకా 1 అవకాశం మాత్రమే మిగిలి ఉంది. దయచేసి మళ్లీ ప్రయత్నించండి."
        ),
        "otp_locked": "ఓటీపీ ప్రయత్నాల పరిమితి పూర్తయింది. భద్రత కోసం కాల్ ముగించబడుతోంది.",
        "no_lands": "మీ రైతు ప్రొఫైల్‌కు నమోదిత భూమి వివరాలు కనుగొనబడలేదు. కాల్ ముగించబడుతోంది.",
        "land_option": "సర్వే నంబర్ {survey_number} ({village} లో {acreage} ఎకరాలు) కోసం {option} నొక్కండి.",
        "land_selection_intro": (
            "ఓటీపీ ధృవీకరించబడింది. స్వాగతం {farmer_name}. "
            "మీ పేరుపై {count} నమోదిత భూమి వివరాలు ఉన్నాయి. {options_text}"
        ),
        "invalid_land": "చెల్లని భూమి ఎంపిక. దయచేసి మీ సర్వే నంబర్‌కు సరిపోయే సంఖ్యను నొక్కండి.",
        "crop_confirm": (
            "మీరు ఎంచుకున్న భూమిలో ఈ సీజన్‌కు {crop_name} నమోదు చేయబడింది. "
            "ఇదే పంటతో కొనసాగడానికి 1 నొక్కండి. పంట మార్చడానికి 2 నొక్కండి."
        ),
        "crop_confirm_invalid": "ప్రస్తుత పంటతో కొనసాగడానికి 1 నొక్కండి, లేదా పంట సమాచారాన్ని మార్చడానికి 2 నొక్కండి.",
        "crop_option": "{crop_name} కోసం {dtmf_option} నొక్కండి.",
        "ask_crop": "ఈ సీజన్‌లో సర్వే నంబర్ {survey_number} లో మీరు ఏ పంట సాగు చేస్తున్నారు? {menu}",
        "invalid_crop_digit": "చెల్లని కీప్యాడ్ అంకె. దయచేసి సరైన పంట ఎంపికను ఎంచుకోండి.",
        "invalid_crop_option": "చెల్లని పంట ఎంపిక. దయచేసి జాబితా చేసిన సంఖ్యను నొక్కండి.",
        "booking_restricted": (
            "మీరు ఇటీవల ఎరువుల బుకింగ్ పూర్తి చేశారు. "
            "మీ తదుపరి బుకింగ్ {next_date} తేదీన లేదా ఆ తర్వాత చేయవచ్చు."
        ),
        "fertilizer_option": "{fertilizer_name} కోసం {dtmf_option} నొక్కండి.",
        "ask_fertilizer": "{crop_name} పంట నిర్ధారించబడింది. మీరు ఏ ఎరువును బుక్ చేయాలనుకుంటున్నారు? {menu}",
        "invalid_fertilizer_digit": "చెల్లని అంకె. దయచేసి సరైన ఎరువు ఎంపికను నొక్కండి.",
        "invalid_fertilizer_option": "చెల్లని ఎరువు ఎంపిక. దయచేసి మళ్లీ ప్రయత్నించండి.",
        "eligibility_unavailable": (
            "ఈ పంట, సీజన్ మరియు ఎరువుకు అర్హత నియమం అందుబాటులో లేదు. "
            "దయచేసి మరో ఎరువును ఎంచుకోండి లేదా కాల్ ముగించండి."
        ),
        "eligibility_error_fallback": "అర్హత లెక్కింపులో లోపం: {error_message}. దయచేసి మరో ఎరువును ఎంచుకోండి లేదా కాల్ ముగించండి.",
        "no_remaining_eligibility": (
            "{fertilizer_name} కోసం మీ అర్హత పరిమితి {eligible_bags} బస్తాలు మరియు "
            "మీరు ఇప్పటికే {confirmed_booked_bags} బస్తాలు బుక్ చేశారు, మిగిలినవి 0 బస్తాలు. "
            "దయచేసి మరో ఎరువును ఎంచుకోండి."
        ),
        "ask_quantity": (
            "{fertilizer_name} కోసం మీ అర్హత కోటా {eligible_bags} బస్తాలు, "
            "ఇప్పటికే బుక్ చేసినవి {confirmed_booked_bags} బస్తాలు, మరియు మిగిలిన అర్హత {remaining_bags} బస్తాలు. "
            "దయచేసి మీరు బుక్ చేయాలనుకుంటున్న బస్తాల సంఖ్యను కీప్యాడ్‌పై నమోదు చేయండి."
        ),
        "invalid_quantity": "దయచేసి బస్తాల సంఖ్యను సరైన ధనాత్మక సంఖ్యగా నమోదు చేయండి.",
        "quantity_must_be_positive": "పరిమాణం సున్నా కంటే ఎక్కువగా ఉండాలి. దయచేసి బస్తాల సంఖ్యను నమోదు చేయండి.",
        "exceeds_eligibility": (
            "మీరు అడిగిన {requested} బస్తాలు మీ మిగిలిన అర్హత {remaining} బస్తాల కంటే ఎక్కువగా ఉన్నాయి. "
            "దయచేసి తక్కువ సంఖ్యను నమోదు చేయండి."
        ),
        "no_suitable_dealer": (
            "సేవా పరిధిలో తగిన స్టాక్ ఉన్న యాక్టివ్ డీలర్ అందుబాటులో లేరు. "
            "దయచేసి తక్కువ సంఖ్యను నమోదు చేయండి లేదా కాల్ ముగించండి."
        ),
        "booking_validation_failed": "ధృవీకరణ విఫలమైంది. దయచేసి తక్కువ సంఖ్యను నమోదు చేయండి.",
        "booking_summary": (
            "బుకింగ్ సారాంశం: సర్వే నంబర్ {survey_number} ({crop_name}) కోసం {quantity} బస్తాల {fertilizer_name}, "
            "డీలర్ {dealer_name} ({distance_km} కిలోమీటర్ల దూరం) కు కేటాయించబడింది. {confirm_prompt}"
        ),
        "book_confirm_prompt": "నిర్ధారించడానికి 1 నొక్కండి. రద్దు చేయడానికి 2 నొక్కండి.",
        "booking_cancelled": "మీ బుకింగ్ రద్దు చేయబడింది. ధన్యవాదాలు.",
        "booking_failed": "బుకింగ్ పూర్తి చేయడం సాధ్యం కాలేదు: {error_message}",
        "booking_final": (
            "మీ ఎరువుల బుకింగ్ విజయవంతంగా పూర్తయింది. "
            "మీ బుకింగ్ ఐడి {booking_ref}. "
            "కేటాయించిన డీలర్ {dealer_name}. "
            "మీరు {quantity} బస్తాలు బుక్ చేశారు. "
            "మీ మొబైల్ నంబర్‌కు నిర్ధారణ సందేశం పంపబడింది. ధన్యవాదాలు."
        ),
    },
    "hi": {
        "welcome_language": (
            "किसान उर्वरक बुकिंग सेवा में आपका स्वागत है। "
            "तेलुगु के लिए 1 दबाएं। अंग्रेजी के लिए 2 दबाएं। हिंदी के लिए 3 दबाएं।"
        ),
        "call_resumed": "कॉल सत्र फिर से शुरू किया गया है।",
        "call_ended": "कॉल समाप्त हो गई है। किसान उर्वरक बुकिंग सेवा का उपयोग करने के लिए धन्यवाद।",
        "call_already_ended": "कॉल समाप्त हो चुकी है।",
        "unregistered": (
            "आपका मोबाइल नंबर किसी सक्रिय किसान पंजीकरण से जुड़ा नहीं है। "
            "कृपया अधिकृत पंजीकरण केंद्र के माध्यम से अपना पंजीकरण पूरा करें।"
        ),
        "inactive": "आपका किसान पंजीकरण वर्तमान में निष्क्रिय है। कृपया अपने स्थानीय कृषि कार्यालय से संपर्क करें।",
        "ask_mobile": "आपका नंबर प्राप्त नहीं हुआ। कृपया अपना 10 अंकों का पंजीकृत मोबाइल नंबर दर्ज करें और हैश दबाएं।",
        "ask_reg_id": "इस मोबाइल नंबर से एक से अधिक किसान खाते जुड़े हैं। कृपया अपना किसान पंजीकरण संख्या दर्ज करें।",
        "ask_otp": "सत्यापन के लिए कृपया अपने पंजीकृत मोबाइल नंबर पर भेजा गया 6 अंकों का ओटीपी दर्ज करें।",
        "ask_otp_dev_hint": "{base_prompt} (डेवलपमेंट डेमो ओटीपी: {otp})",
        "verification_missing": "सत्यापन विवरण उपलब्ध नहीं हैं। कॉल समाप्त की जा रही है।",
        "invalid_otp": "गलत ओटीपी दर्ज किया गया है। कृपया पुनः प्रयास करें।",
        "invalid_otp_remaining_many": (
            "गलत ओटीपी दर्ज किया गया है। आपके पास अभी {remaining} प्रयास शेष हैं। कृपया पुनः प्रयास करें।"
        ),
        "invalid_otp_remaining_one": (
            "गलत ओटीपी दर्ज किया गया है। आपके पास अभी केवल 1 प्रयास शेष है। कृपया पुनः प्रयास करें।"
        ),
        "otp_locked": "अधिकतम ओटीपी प्रयास समाप्त हो गए हैं। सुरक्षा के लिए कॉल समाप्त की जा रही है।",
        "no_lands": "आपकी किसान प्रोफ़ाइल के लिए कोई पंजीकृत भूमि पार्सल नहीं मिला। कॉल समाप्त की जा रही है।",
        "land_option": "सर्वे नंबर {survey_number} ({village} में {acreage} एकड़) के लिए {option} दबाएं।",
        "land_selection_intro": (
            "ओटीपी सत्यापित हो गया है। स्वागत है {farmer_name}। "
            "आपके पास {count} पंजीकृत भूमि पार्सल हैं। {options_text}"
        ),
        "invalid_land": "अमान्य भूमि चयन। कृपया अपने सर्वे नंबर से मेल खाने वाला नंबर दबाएं।",
        "crop_confirm": (
            "आपकी चुनी गई भूमि पर इस मौसम के लिए {crop_name} दर्ज है। "
            "मौजूदा फसल के साथ आगे बढ़ने के लिए 1 दबाएं। फसल बदलने के लिए 2 दबाएं।"
        ),
        "crop_confirm_invalid": "मौजूदा फसल के साथ आगे बढ़ने के लिए 1 दबाएं, या फसल जानकारी अपडेट करने के लिए 2 दबाएं।",
        "crop_option": "{crop_name} के लिए {dtmf_option} दबाएं।",
        "ask_crop": "इस मौसम में आपने सर्वे नंबर {survey_number} पर कौन सी फसल उगाई है? {menu}",
        "invalid_crop_digit": "अमान्य कीपैड अंक। कृपया एक मान्य फसल विकल्प चुनें।",
        "invalid_crop_option": "अमान्य फसल विकल्प। कृपया सूचीबद्ध संख्या दबाएं।",
        "booking_restricted": (
            "आपने हाल ही में उर्वरक बुकिंग पूरी की है। "
            "आपकी अगली बुकिंग {next_date} को या उसके बाद की जा सकती है।"
        ),
        "fertilizer_option": "{fertilizer_name} के लिए {dtmf_option} दबाएं।",
        "ask_fertilizer": "फसल {crop_name} की पुष्टि हो गई है। आप कौन सा उर्वरक बुक करना चाहते हैं? {menu}",
        "invalid_fertilizer_digit": "अमान्य अंक। कृपया एक मान्य उर्वरक विकल्प दबाएं।",
        "invalid_fertilizer_option": "अमान्य उर्वरक चयन। कृपया पुनः प्रयास करें।",
        "eligibility_unavailable": (
            "इस फसल, मौसम और उर्वरक के लिए कोई पात्रता नियम उपलब्ध नहीं है। "
            "कृपया कोई अन्य उर्वरक चुनें या कॉल समाप्त करें।"
        ),
        "eligibility_error_fallback": "पात्रता गणना में त्रुटि: {error_message}। कृपया कोई अन्य उर्वरक चुनें या कॉल समाप्त करें।",
        "no_remaining_eligibility": (
            "{fertilizer_name} के लिए आपकी पात्र सीमा {eligible_bags} बैग है और "
            "आप पहले ही {confirmed_booked_bags} बैग बुक कर चुके हैं, शेष 0 बैग बचे हैं। "
            "कृपया कोई अन्य उर्वरक चुनें।"
        ),
        "ask_quantity": (
            "{fertilizer_name} के लिए आपका पात्र कोटा {eligible_bags} बैग है, "
            "पहले से बुक किए गए {confirmed_booked_bags} बैग हैं, और शेष पात्रता {remaining_bags} बैग है। "
            "कृपया कीपैड का उपयोग करके बुक करने के लिए बैग की संख्या दर्ज करें।"
        ),
        "invalid_quantity": "कृपया बैग की एक मान्य सकारात्मक संख्या दर्ज करें।",
        "quantity_must_be_positive": "मात्रा शून्य से अधिक होनी चाहिए। कृपया बैग की संख्या दर्ज करें।",
        "exceeds_eligibility": (
            "मांगे गए {requested} बैग आपकी शेष पात्रता {remaining} बैग से अधिक हैं। "
            "कृपया कम मात्रा दर्ज करें।"
        ),
        "no_suitable_dealer": (
            "सेवा क्षेत्र में पर्याप्त स्टॉक वाला कोई सक्रिय डीलर उपलब्ध नहीं है। "
            "कृपया कम मात्रा दर्ज करें या कॉल समाप्त करें।"
        ),
        "booking_validation_failed": "सत्यापन विफल रहा। कृपया कम मात्रा दर्ज करें।",
        "booking_summary": (
            "बुकिंग सारांश: सर्वे नंबर {survey_number} ({crop_name}) के लिए {fertilizer_name} के {quantity} बैग, "
            "डीलर {dealer_name} ({distance_km} किमी दूर) को आवंटित किए गए हैं। {confirm_prompt}"
        ),
        "book_confirm_prompt": "पुष्टि करने के लिए 1 दबाएं। रद्द करने के लिए 2 दबाएं।",
        "booking_cancelled": "आपकी बुकिंग रद्द कर दी गई है। धन्यवाद।",
        "booking_failed": "बुकिंग पूरी करने में असमर्थ: {error_message}",
        "booking_final": (
            "आपकी उर्वरक बुकिंग सफलतापूर्वक पूरी हो गई है। "
            "आपकी बुकिंग आईडी {booking_ref} है। "
            "आपका आवंटित डीलर {dealer_name} है। "
            "आपने {quantity} बैग बुक किए हैं। "
            "आपके पंजीकृत मोबाइल नंबर पर पुष्टिकरण संदेश भेजा गया है। धन्यवाद।"
        ),
    },
}


_TTS_CACHE: dict[tuple[str, str, str, str], str] = {}
_TTS_CACHE_LOCK = threading.Lock()
_MAX_TTS_CACHE_ENTRIES = 200
DEFAULT_PREMADE_VOICE_ID = "EXAVITQu4vr4xnSDxMaL"


def _normalize_tts_text(text: str) -> str:
    """Collapse redundant whitespace so TTS pacing and caching are consistent."""
    return " ".join(text.split())


class ElevenLabsClient:
    """Voice generation & Conversational AI adapter.

    Voice layer is strictly decoupled from business logic.
    Falls back cleanly to mock mode when ELEVENLABS_API_KEY is absent.
    """

    def get_prompt(self, key: str, language: str = "en", **kwargs: Any) -> str:
        lang_map = MULTILINGUAL_PROMPTS.get(language, MULTILINGUAL_PROMPTS["en"])
        template = lang_map.get(key) or MULTILINGUAL_PROMPTS["en"].get(key, "")
        return template.format(**kwargs) if kwargs else template

    def _build_tts_payload(self, text: str, language: str, settings: Any) -> tuple[str, dict[str, Any]]:
        is_telugu = language == "te"
        # eleven_multilingual_v2 does not support Telugu; eleven_v3 supports Telugu natively.
        model_id = (
            settings.ELEVENLABS_TELUGU_MODEL_ID
            if is_telugu
            else settings.ELEVENLABS_MULTILINGUAL_MODEL_ID
        )
        payload: dict[str, Any] = {
            "text": text,
            "model_id": model_id,
            "voice_settings": {
                "stability": (
                    settings.ELEVENLABS_STABILITY_TE
                    if is_telugu
                    else settings.ELEVENLABS_STABILITY_DEFAULT
                ),
                "similarity_boost": settings.ELEVENLABS_SIMILARITY_BOOST,
                "use_speaker_boost": settings.ELEVENLABS_USE_SPEAKER_BOOST,
                "speed": (
                    settings.ELEVENLABS_VOICE_SPEED_TE
                    if is_telugu
                    else settings.ELEVENLABS_VOICE_SPEED_DEFAULT
                ),
            },
        }
        if is_telugu:
            payload["language_code"] = "te"
        return model_id, payload

    def synthesize_speech(self, text: str, language: str = "en") -> VoiceSynthesisResult:
        settings = get_settings()
        if settings.effective_voice_mode != "elevenlabs":
            return VoiceSynthesisResult(
                mode="mock",
                text=text,
                language=language,
                audio_base64=None,
            )

        normalized_text = _normalize_tts_text(text)
        if not normalized_text:
            return VoiceSynthesisResult(mode="mock", text=text, language=language)

        primary_voice_id = (settings.ELEVENLABS_VOICE_ID or DEFAULT_PREMADE_VOICE_ID).strip()
        model_id, payload = self._build_tts_payload(normalized_text, language, settings)
        cache_key = (primary_voice_id, model_id, language, normalized_text)
        with _TTS_CACHE_LOCK:
            cached = _TTS_CACHE.get(cache_key)
        if cached:
            return VoiceSynthesisResult(
                mode="elevenlabs",
                text=text,
                language=language,
                audio_base64=cached,
            )

        candidate_voices = [primary_voice_id]
        if primary_voice_id != DEFAULT_PREMADE_VOICE_ID:
            candidate_voices.append(DEFAULT_PREMADE_VOICE_ID)

        headers = {
            "xi-api-key": settings.ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        }
        output_format = settings.ELEVENLABS_OUTPUT_FORMAT or "mp3_44100_128"

        try:
            with httpx.Client(timeout=20.0) as client:
                for idx, vid in enumerate(candidate_voices):
                    url = f"https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format={output_format}"
                    resp = client.post(url, headers=headers, json=payload)
                    if resp.status_code in (402, 404) and idx + 1 < len(candidate_voices):
                        logger.warning(
                            "ElevenLabs voice %s returned %s; retrying with premade voice %s",
                            vid,
                            resp.status_code,
                            candidate_voices[idx + 1],
                        )
                        continue
                    if resp.status_code >= 400:
                        logger.warning(
                            "ElevenLabs TTS returned %s (%s); falling back to mock",
                            resp.status_code,
                            resp.text[:200],
                        )
                        return VoiceSynthesisResult(mode="mock", text=text, language=language)
                    encoded = base64.b64encode(resp.content).decode("ascii")
                    with _TTS_CACHE_LOCK:
                        if len(_TTS_CACHE) >= _MAX_TTS_CACHE_ENTRIES:
                            _TTS_CACHE.pop(next(iter(_TTS_CACHE)))
                        _TTS_CACHE[cache_key] = encoded
                    return VoiceSynthesisResult(
                        mode="elevenlabs",
                        text=text,
                        language=language,
                        audio_base64=encoded,
                    )
            return VoiceSynthesisResult(mode="mock", text=text, language=language)
        except Exception:
            logger.exception("ElevenLabs TTS failed; falling back to mock")
            return VoiceSynthesisResult(mode="mock", text=text, language=language)

    def get_exotel_convai_config(self, backend_base_url: str) -> dict[str, Any]:
        settings = get_settings()
        return {
            "mode": settings.effective_voice_mode,
            "agent_id": settings.ELEVENLABS_AGENT_ID or None,
            "exotel_websocket_endpoints": {
                "india_residency": "wss://api.in.residency.elevenlabs.io/v1/convai/conversation/exotel",
                "global": "wss://api.elevenlabs.io/v1/convai/conversation/exotel",
            },
            "authoritative_backend_webhooks": {
                "lookup_mobile": f"{backend_base_url}/api/v1/registry/lookup-mobile",
                "verify_otp": f"{backend_base_url}/api/v1/auth/verify-otp",
                "crop_declaration": f"{backend_base_url}/api/v1/lands/{{land_id}}/crop-declaration",
                "eligibility": f"{backend_base_url}/api/v1/eligibility/calculate",
                "create_booking": f"{backend_base_url}/api/v1/bookings",
            },
            "guardrails": [
                "Never calculate eligibility independently",
                "Never confirm an uncommitted booking",
                "Never bypass OTP or 15-day restriction",
                "Use DTMF for critical farmer selections",
            ],
        }
