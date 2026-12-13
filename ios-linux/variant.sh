# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Burger Tycoon har bara en variant.
#   . ios-linux/variant.sh [burgertycoon]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-burgertycoon}
case "$VARIANT" in
  burgertycoon) APPNAMN=BurgerTycoon; BUNDLE=io.eightbitcat.burgertycoon; APPID=6846572060; NAMN="Burger Tycoon"; SCHEMA=burgertycoon ;;
  *) echo "okänd variant «$VARIANT» (burgertycoon)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
