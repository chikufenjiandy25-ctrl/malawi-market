// ============================================
// MALAWI MARKET - SUPABASE CONFIGURATION
// ============================================

(function () {

    const SUPABASE_URL =
        "https://herakzhxduzvtxhkvbez.supabase.co";

    const SUPABASE_ANON_KEY =
        "sb_publishable_aSHkWH_ewviqkIsbPU5f7A_JDML5U6F";

    if (!window.supabase) {
        console.error("Supabase library was not loaded.");
        return;
    }

    if (window.supabaseClient) {
        console.log("Supabase client already initialized.");
        return;
    }

    window.supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    );

    console.log(
        "Malawi Market Supabase connection initialized."
    );

})();