 // ============================================
// MALAWI MARKET - COMPLETE CHECKOUT SYSTEM
// ============================================

(function initializeCheckout() {

    // ============================================
    // ELEMENTS
    // ============================================

    const checkoutForm = document.getElementById("checkoutForm");
    const checkoutItems = document.getElementById("checkoutItems");
    const checkoutTotal = document.getElementById("checkoutTotal");
    const checkoutMessage = document.getElementById("checkoutMessage");

    if (!checkoutForm || !checkoutItems || !checkoutTotal) {
        return;
    }

    // ============================================
    // SETTINGS
    // ============================================

    const CART_KEY = "malawiMarketCart";
    const CHECKOUT_KEY = "malawiMarketCheckoutChoice";

    const allowedPaymentMethods = [
        "airtel_money",
        "tnm_mpamba",
        "visa",
        "mastercard",
        "bank_transfer",
        "cash_on_delivery"
    ];

    let checkoutProcessing = false;
    let checkoutRedirecting = false;

    const submitButton = checkoutForm.querySelector(
        'button[type="submit"]'
    );

    const originalButtonText = submitButton
        ? submitButton.textContent
        : "Place Order";


    // ============================================
    // CART FUNCTIONS
    // ============================================

    function getCart() {

        try {

            const cart = JSON.parse(
                localStorage.getItem(CART_KEY) || "[]"
            );

            return Array.isArray(cart) ? cart : [];

        } catch (error) {

            console.error("Cart reading error:", error);

            return [];

        }

    }


    function formatMoney(amount) {

        return "MK " + Number(amount).toLocaleString("en-US");

    }


    // ============================================
    // DISPLAY CHECKOUT ITEMS
    // ============================================

    function displayCheckout() {

        const cart = getCart();

        checkoutItems.innerHTML = "";

        if (cart.length === 0) {

            checkoutItems.textContent =
                "Your shopping cart is empty.";

            checkoutTotal.textContent = "Total: MK 0";

            return;

        }

        let total = 0;

        cart.forEach(item => {

            const quantity = Number(item.quantity);
            const price = Number(item.price);

            const subtotal = price * quantity;

            total += subtotal;

            const row = document.createElement("p");

            const productName =
                item.product_name || "Product";

            row.textContent =
                productName +
                " × " +
                quantity +
                " — " +
                formatMoney(subtotal);

            checkoutItems.appendChild(row);

        });

        checkoutTotal.textContent =
            "Total: " + formatMoney(total);

    }


    // ============================================
    // MESSAGE DISPLAY
    // ============================================

    function showMessage(message, type = "error") {

        if (!checkoutMessage) return;

        checkoutMessage.textContent = message;

        checkoutMessage.style.color =
            type === "success" ? "#087443" : "#b42318";

    }


    // ============================================
    // BUTTON CONTROL
    // ============================================

    function setButtonState(disabled, text) {

        if (!submitButton) return;

        submitButton.disabled = disabled;

        submitButton.textContent = text;

    }


    // ============================================
    // CART VALIDATION
    // ============================================

    function validateCart(cart) {

        if (!cart.length) {

            return "Your shopping cart is empty.";

        }

        for (const item of cart) {

            const quantity = Number(item.quantity);

            if (!item.id) {

                return "A product in your cart has an invalid ID.";

            }

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
            ) {

                return "Your cart contains an invalid product quantity.";

            }

            if (
                !Number.isFinite(Number(item.price)) ||
                Number(item.price) < 0
            ) {

                return "A product in your cart has an invalid price.";

            }

        }

        return null;

    }


    // ============================================
    // DELIVERY DETAILS
    // ============================================

    function getDeliveryDetails() {

        const details = {

            name: document.getElementById("deliveryName")
                ?.value.trim(),

            phone: document.getElementById("deliveryPhone")
                ?.value.trim(),

            region: document.getElementById("deliveryRegion")
                ?.value,

            district: document.getElementById("deliveryDistrict")
                ?.value.trim(),

            address: document.getElementById("deliveryAddress")
                ?.value.trim()

        };

        if (
            !details.name ||
            !details.phone ||
            !details.region ||
            !details.district ||
            !details.address
        ) {

            return {
                error: "Please complete all delivery details."
            };

        }

        if (details.phone.length < 7) {

            return {
                error: "Please enter a valid delivery phone number."
            };

        }

        return {
            details: details
        };

    }


    // ============================================
    // PAYMENT METHOD
    // ============================================

    function getPaymentMethod() {

        return checkoutForm.querySelector(
            'input[name="paymentMethod"]:checked'
        )?.value || null;

    }


    function validatePaymentMethod(method) {

        return allowedPaymentMethods.includes(method);

    }


    // ============================================
    // CREATE ORDER
    // ============================================

    async function createOrder(orderDetails) {

        const {
            data: orderId,
            error: orderError
        } = await supabaseClient.rpc(
            "place_market_order",
            orderDetails
        );

        if (orderError) {

            console.error(
                "Supabase order creation error:",
                orderError
            );

            throw new Error(
                orderError.message ||
                "Could not create your order."
            );

        }

        if (!orderId) {

            throw new Error(
                "Supabase did not return an order ID."
            );

        }

        return orderId;

    }


    // ============================================
    // CHECKOUT SUBMISSION
    // ============================================

    checkoutForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            if (checkoutProcessing) return;

            // Check Supabase availability

            if (
                typeof supabaseClient === "undefined" ||
                !supabaseClient
            ) {

                showMessage(
                    "Connection error. Please try again later."
                );

                return;

            }


            // ========================================
            // VALIDATE CART
            // ========================================

            const cart = getCart();

            const cartError = validateCart(cart);

            if (cartError) {

                showMessage(cartError);

                return;

            }


            // ========================================
            // VALIDATE PAYMENT
            // ========================================

            const paymentMethod = getPaymentMethod();

            if (
                !paymentMethod ||
                !validatePaymentMethod(paymentMethod)
            ) {

                showMessage(
                    "Please select a valid payment method."
                );

                return;

            }


            // ========================================
            // VALIDATE DELIVERY DETAILS
            // ========================================

            const deliveryResult = getDeliveryDetails();

            if (deliveryResult.error) {

                showMessage(deliveryResult.error);

                return;

            }

            const delivery = deliveryResult.details;


            // ========================================
            // PREVENT DUPLICATE SUBMISSIONS
            // ========================================

            checkoutProcessing = true;

            setButtonState(
                true,
                "Checking Account..."
            );


            try {

                // ====================================
                // VERIFY CUSTOMER SESSION
                // ====================================

                showMessage(
                    "Checking your account...",
                    "success"
                );

                const {
                    data: userData,
                    error: userError
                } = await supabaseClient.auth.getUser();

                if (
                    userError ||
                    !userData ||
                    !userData.user
                ) {

                    throw new Error(
                        "Your session has expired. Please log in again."
                    );

                }


                // ====================================
                // PREPARE ORDER ITEMS
                // ====================================

                const orderItems = cart.map(item => ({

                    product_id: item.id,

                    quantity: Number(item.quantity)

                }));


                // ====================================
                // PREPARE SUPABASE PARAMETERS
                // ====================================

                const orderDetails = {

                    p_items: orderItems,

                    p_name: delivery.name,

                    p_phone: delivery.phone,

                    p_region: delivery.region,

                    p_district: delivery.district,

                    p_address: delivery.address,

                    p_payment_method: paymentMethod

                };


                // ====================================
                // CREATE ORDER
                // ====================================

                setButtonState(
                    true,
                    "Creating Order..."
                );

                showMessage(
                    "Creating your order...",
                    "success"
                );

                const orderId = await createOrder(orderDetails);


                // ====================================
                // SAVE CHECKOUT INFORMATION
                // ====================================

                sessionStorage.setItem(

                    CHECKOUT_KEY,

                    JSON.stringify({

                        orderId: orderId,

                        paymentMethod: paymentMethod,

                        createdAt: new Date().toISOString()

                    })

                );


                // ====================================
                // CLEAR CART
                // ====================================

                localStorage.removeItem(CART_KEY);


                // ====================================
                // REDIRECT TO ORDER SUCCESS PAGE
                // ====================================

                checkoutRedirecting = true;

                showMessage(
                    "Your order has been created successfully. Redirecting...",
                    "success"
                );

                setButtonState(
                    true,
                    "Order Created!"
                );

                window.location.href =
                    "order-success.html?id=" +
                    encodeURIComponent(orderId);

            }

            catch (error) {

                console.error(
                    "Malawi Market checkout error:",
                    error
                );

                showMessage(
                    error.message ||
                    "Something went wrong. Please try again."
                );

                checkoutProcessing = false;

                setButtonState(
                    false,
                    originalButtonText
                );

            }

            finally {

                if (!checkoutRedirecting) {

                    checkoutProcessing = false;

                    setButtonState(
                        false,
                        originalButtonText
                    );

                }

            }

        }

    );


    // ============================================
    // INITIALIZE CHECKOUT PAGE
    // ============================================

    displayCheckout();

    console.log(
        "Malawi Market checkout initialized successfully."
    );

})();