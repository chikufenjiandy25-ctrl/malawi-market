// ============================================
// MALAWI MARKET - SHOP DIRECTORY SYSTEM
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    const shopContainer = document.getElementById("liveShops");
    const searchInput = document.getElementById("shopSearch");
    const searchButton = document.getElementById("searchShops");
    const regionButtons = document.querySelectorAll("[data-region]");

    if (!shopContainer) {
        console.error("Shop directory container was not found.");
        return;
    }

    if (!window.supabaseClient) {
        showError("Unable to connect to the marketplace. Please refresh.");
        console.error("Supabase client is unavailable.");
        return;
    }

    let allShops = [];
    let selectedRegion = "all";

    // ========================================
    // DISPLAY ERROR
    // ========================================

    function showError(message) {

        shopContainer.innerHTML = "";

        const paragraph = document.createElement("p");
        paragraph.textContent = message;

        shopContainer.appendChild(paragraph);

    }

    // ========================================
    // CREATE SHOP CARD
    // ========================================

    function createShopCard(shop) {

        const card = document.createElement("article");
        card.className = "shop-card";

        const imageWrapper = document.createElement("div");
        imageWrapper.className = "shop-card-image";

        const image = document.createElement("img");

        image.src = shop.logo_url ||
            shop.cover_image_url ||
            "https://placehold.co/600x400/eaf3ef/063e32?text=Malawi+Market";

        image.alt = shop.business_name || "Malawi Market shop";

        image.loading = "lazy";

        image.onerror = function () {
            this.onerror = null;
            this.src =
                "https://placehold.co/600x400/eaf3ef/063e32?text=Malawi+Market";
        };

        imageWrapper.appendChild(image);

        const information = document.createElement("div");
        information.className = "shop-card-info";

        const name = document.createElement("h3");
        name.textContent = shop.business_name || "Unnamed Shop";

        const category = document.createElement("p");
        category.textContent =
            shop.business_category || "General Shop";

        const location = document.createElement("p");
        location.textContent = [
            shop.district,
            shop.region
        ].filter(Boolean).join(", ");

        const badge = document.createElement("span");
        badge.className = "shop-verification";

        badge.textContent = shop.is_verified
            ? "✓ Verified Shop"
            : "Approved Shop";

        const button = document.createElement("a");

        button.className = "shop-view-button";
        button.textContent = "Visit Shop →";

        button.href =
            "shop-profile.html?id=" +
            encodeURIComponent(shop.seller_id);

        information.appendChild(name);
        information.appendChild(category);
        information.appendChild(location);
        information.appendChild(badge);
        information.appendChild(button);

        card.appendChild(imageWrapper);
        card.appendChild(information);

        return card;

    }

    // ========================================
    // DISPLAY SHOPS
    // ========================================

    function displayShops(shops) {

        shopContainer.innerHTML = "";

        if (!shops.length) {

            const message = document.createElement("p");

            message.textContent =
                "No shops found. Try another search or region.";

            shopContainer.appendChild(message);

            return;

        }

        shops.forEach(function (shop) {

            shopContainer.appendChild(
                createShopCard(shop)
            );

        });

    }

    // ========================================
    // FILTER SHOPS
    // ========================================

    function filterShops() {

        const searchTerm = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const filteredShops = allShops.filter(function (shop) {

            const searchableText = [
                shop.business_name,
                shop.business_category,
                shop.region,
                shop.district
            ].join(" ").toLowerCase();

            const matchesSearch =
                searchableText.includes(searchTerm);

            const shopRegion = (shop.region || "").toLowerCase();

            const matchesRegion =
                selectedRegion === "all" ||
                shopRegion.includes(selectedRegion);

            return matchesSearch && matchesRegion;

        });

        displayShops(filteredShops);

    }

    // ========================================
    // LOAD APPROVED SHOPS FROM SUPABASE
    // ========================================

    async function loadShops() {

        shopContainer.innerHTML =
            "<p>Loading approved shops...</p>";

        try {

            const { data, error } =
                await window.supabaseClient.rpc(
                    "get_public_shops"
                );

            if (error) {

                console.error(
                    "Shop loading error:",
                    error
                );

                throw error;

            }

            allShops = Array.isArray(data) ? data : [];

            filterShops();

            console.log(
                "Malawi Market shops loaded:",
                allShops.length
            );

        } catch (error) {

            console.error(
                "Could not load approved shops:",
                error
            );

            showError(
                "We couldn't load the shops right now. Please try again later."
            );

        }

    }

    // ========================================
    // SEARCH BUTTON
    // ========================================

    if (searchButton) {

        searchButton.addEventListener(
            "click",
            filterShops
        );

    }

    // ========================================
    // LIVE SEARCH
    // ========================================

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            filterShops
        );

    }

    // ========================================
    // REGION FILTERS
    // ========================================

    regionButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            selectedRegion =
                (button.dataset.region || "all").toLowerCase();

            regionButtons.forEach(function (item) {
                item.classList.remove("active");
            });

            button.classList.add("active");

            filterShops();

        });

    });

    // ========================================
    // START DIRECTORY
    // ========================================

    loadShops();

});