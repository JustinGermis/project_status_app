#!/bin/bash
# ============================================
# COMPANION PLATFORM: Full Data Setup
# ============================================
# Run this script to set up all synthetic data
#
# Prerequisites:
# - SUPABASE_URL environment variable set
# - SUPABASE_SERVICE_ROLE_KEY environment variable set
# - Node.js and npx installed
# ============================================

set -e

echo "🚀 COMPANION PLATFORM: Full Data Setup"
echo "======================================"
echo ""

# Check environment variables
if [ -z "$SUPABASE_URL" ]; then
    echo "❌ Error: SUPABASE_URL environment variable not set"
    echo "   Set it with: export SUPABASE_URL=your-supabase-url"
    exit 1
fi

if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ Error: SUPABASE_SERVICE_ROLE_KEY environment variable not set"
    echo "   Set it with: export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key"
    exit 1
fi

echo "✓ Environment variables set"
echo ""

# Change to the seed directory
cd "$(dirname "$0")"

echo "📋 Step 1: Generate original company data"
echo "   (PitPat, Waggel, Joii, Biscuit)"
echo ""
npx tsx generate_original_company_data.ts

echo ""
echo "📋 Step 2: Generate correlated extra data"
echo "   (vet_records_extra, nutrition_extra, etc.)"
echo ""
npx tsx generate_companion_extra_data.ts

echo ""
echo "======================================"
echo "✅ ALL DATA GENERATED SUCCESSFULLY!"
echo "======================================"
echo ""
echo "Your database now contains:"
echo "  • 500 pets across 4 companies"
echo "  • 90,000+ activity records"
echo "  • Insurance policies and claims"
echo "  • AI triage sessions"
echo "  • Dog walking records"
echo "  • Vet records with embedded correlations"
echo "  • Nutrition tracking"
echo "  • Social connections"
echo "  • And more..."
echo ""
echo "The apps at /apps should now show real data!"
