"""Seed data for Culinary Duo — India and Italy curricula."""
import json

from database import SessionLocal, engine, Base
from models import Country, Lesson, Step, Unit, UserProgress


def _j(obj) -> str:
    return json.dumps(obj)


def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Idempotency: skip if countries already exist
        if db.query(Country).count() > 0:
            print("Database already seeded — skipping.")
            return

        # Ensure default user exists
        user = db.query(UserProgress).filter(UserProgress.id == 1).first()
        if not user:
            user = UserProgress(id=1, xp=0, streak_days=1, hearts=5, completed_lesson_ids_json="[]")
            db.add(user)
            db.flush()

        # ---------------- Country 1: India ----------------
        india = Country(
            name="India",
            flag_emoji="🇮🇳",
            description="Master the bold, layered flavours of India — from whole spices and sizzling tadka to comforting dals and fragrant rice.",
            tagline="Spice, sizzle, soul — cook India like a pro.",
        )
        db.add(india)
        db.flush()

        india_u1 = Unit(
            country_id=india.id,
            order_index=1,
            title="The Masala Box & Aromatics",
            description="Learn to wield whole and ground spices, master the sizzle of tadka, and build the ginger-garlic-onion base that powers almost every Indian dish.",
        )
        db.add(india_u1)
        db.flush()

        india_u2 = Unit(
            country_id=india.id,
            order_index=2,
            title="Classic Foundations & Dishes",
            description="Put your foundations to work: cook a comforting dal tadka and fluffy jeera rice — the heart of every Indian thali.",
        )
        db.add(india_u2)
        db.flush()

        # --- India Lesson 1: Whole vs. Ground Spices (quiz) ---
        l = Lesson(unit_id=india_u1.id, order_index=1, title="Whole vs. Ground Spices", xp_reward=20, lesson_type="quiz")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="mcq",
                 prompt_text="Which of these is a WHOLE spice (not ground)?",
                 options_json=_j(["Turmeric powder", "Cumin seeds", "Garam masala powder", "Chilli powder"]),
                 correct_answer="Cumin seeds",
                 explanation="Whole spices like cumin seeds, mustard seeds and cardamom pods keep their volatile oils locked inside. Ground spices lose aroma quickly once powdered.",
                 chef_tip="Toast whole spices in a dry pan for 30 seconds to wake up their oils before grinding."),
            Step(lesson_id=l.id, order_index=2, step_type="mcq",
                 prompt_text="When should you add ground spices like turmeric and chilli powder to a curry?",
                 options_json=_j(["At the very end, off the heat", "Into hot oil/fat at the start of cooking", "Only after the dish is plated", "They can be added anytime — it doesn't matter"]),
                 correct_answer="Into hot oil/fat at the start of cooking",
                 explanation="Ground spices need fat and gentle heat to bloom and release flavour. Adding them late means they stay raw and dusty.",
                 chef_tip="Bloom ground spices in oil for 20–30 seconds — never let them brown or they'll turn bitter."),
            Step(lesson_id=l.id, order_index=3, step_type="match",
                 prompt_text="Match each spice to its flavour profile.",
                 options_json=_j([
                     {"left": "Cumin seeds", "right": "Earthy, warm, smoky"},
                     {"left": "Cardamom pods", "right": "Sweet, floral, aromatic"},
                     {"left": "Turmeric", "right": "Earthy, slightly bitter, golden colour"},
                     {"left": "Mustard seeds", "right": "Sharp, pungent, nutty"},
                 ]),
                 correct_answer="",
                 explanation="Knowing flavour profiles helps you balance a dish — earthy cumin, sweet cardamom, golden turmeric, sharp mustard.",
                 chef_tip="Smell each spice before cooking — your nose is the best guide."),
            Step(lesson_id=l.id, order_index=4, step_type="mcq",
                 prompt_text="Why do Indian cooks keep whole spices in a masala dabba (spice box)?",
                 options_json=_j(["For decoration", "Because whole spices stay fresh and fragrant far longer than ground ones", "Because whole spices are cheaper to ship", "To impress guests"]),
                 correct_answer="Because whole spices stay fresh and fragrant far longer than ground ones",
                 explanation="Whole spices can last 6–12 months. Once ground, their essential oils oxidise within weeks. Grind fresh in small batches for maximum flavour.",
                 chef_tip="Grind whole spices just before use with a mortar and pestle for the most fragrant garam masala."),
            Step(lesson_id=l.id, order_index=5, step_type="mcq",
                 prompt_text="Which spice gives dal and curries their signature golden-yellow colour?",
                 options_json=_j(["Cumin", "Turmeric", "Coriander leaves", "Black pepper"]),
                 correct_answer="Turmeric",
                 explanation="Turmeric contains curcumin, which stains everything golden. A pinch colours a whole pot of dal beautifully.",
                 chef_tip="Turmeric stains hands and boards — wear gloves or rinse quickly with warm water."),
        ])

        # --- India Lesson 2: The Art of Tadka (quiz) ---
        l = Lesson(unit_id=india_u1.id, order_index=2, title="The Art of Tadka / Tempering", xp_reward=25, lesson_type="quiz")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="mcq",
                 prompt_text="What is tadka (tempering)?",
                 options_json=_j(["A type of flatbread", "Blooming whole spices in hot fat and pouring the sizzle over a dish", "A slow-cooked stew", "A dessert made with spices"]),
                 correct_answer="Blooming whole spices in hot fat and pouring the sizzle over a dish",
                 explanation="Tadka is the technique of heating ghee or oil, frying spices and aromatics until they sizzle, then pouring that fragrant fat over the finished dish.",
                 chef_tip="Heat the fat until it shimmers but doesn't smoke — that's the perfect tadka temperature."),
            Step(lesson_id=l.id, order_index=2, step_type="mcq",
                 prompt_text="In what order should you add spices to hot oil for tadka?",
                 options_json=_j(["Softest first, then hardest", "Hardest first (mustard, cumin), then softest (garlic, chilli, hing)", "All at once", "It doesn't matter"]),
                 correct_answer="Hardest first (mustard, cumin), then softest (garlic, chilli, hing)",
                 explanation="Hard whole spices need more time to crackle and release flavour. Delicate items like garlic and dried chillies go in last so they don't burn.",
                 chef_tip="Add mustard seeds first and wait for them to pop — that pop tells you the oil is hot enough."),
            Step(lesson_id=l.id, order_index=3, step_type="mcq",
                 prompt_text="What does the popping of mustard seeds tell you?",
                 options_json=_j(["The oil is too hot", "The oil is at the right temperature and the seeds are releasing flavour", "The seeds are burnt", "Nothing — it's just noise"]),
                 correct_answer="The oil is at the right temperature and the seeds are releasing flavour",
                 explanation="Mustard seeds pop when their moisture flashes to steam. That sound is your cue that the tadka is ready for the next spice.",
                 chef_tip="Cover the pan loosely with a lid when mustard pops to stop splatter."),
            Step(lesson_id=l.id, order_index=4, step_type="match",
                 prompt_text="Match each tadka ingredient to its role.",
                 options_json=_j([
                     {"left": "Mustard seeds", "right": "Pop first, sharp bite"},
                     {"left": "Cumin seeds", "right": "Earthy crackle"},
                     {"left": "Dried red chilli", "right": "Smoky heat"},
                     {"left": "Hing (asafoetida)", "right": "Garlicky, savoury depth"},
                 ]),
                 correct_answer="",
                 explanation="Each tadka ingredient plays a distinct role — together they create the signature sizzle and aroma.",
                 chef_tip="Hing is potent — a tiny pinch goes a long way."),
            Step(lesson_id=l.id, order_index=5, step_type="mcq",
                 prompt_text="When is tadka usually added to dal or vegetables?",
                 options_json=_j(["At the start of cooking", "At the very end, poured over the finished dish", "Only in the middle", "Never — it's only for decoration"]),
                 correct_answer="At the very end, poured over the finished dish",
                 explanation="Tadka is a finishing flourish. The sizzling spiced fat is poured over the hot dish at the end so its aroma hits you the moment you lift the lid.",
                 chef_tip="Pour tadka over the dish and immediately cover with a lid to trap the aroma."),
        ])

        # --- India Lesson 3: Ginger-Garlic-Onion Base (cooking) ---
        l = Lesson(unit_id=india_u1.id, order_index=3, title="Building the Ginger-Garlic-Onion Base", xp_reward=40, lesson_type="cooking")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="cook_instruction",
                 prompt_text="Prep your aromatics: Peel and finely chop 1 large onion. Mince 1 tbsp ginger and 1 tbsp garlic (or make a paste). Slice 1 green chilli. Gather 2 tbsp oil or ghee, 1 tsp cumin seeds, 1 tsp turmeric, 1 tsp coriander powder, ½ tsp chilli powder, ½ tsp garam masala, and salt to taste.",
                 explanation="A good mise en place makes cooking calm and joyful.",
                 chef_tip="Fresh ginger-garlic paste beats store-bought every time — pound it with a pinch of salt in a mortar."),
            Step(lesson_id=l.id, order_index=2, step_type="cook_timer",
                 prompt_text="Heat oil in a heavy pan on medium heat. Add cumin seeds and let them sizzle until fragrant.",
                 timer_seconds=20,
                 explanation="Cumin sizzling in oil is the first aroma of Indian cooking.",
                 chef_tip="If cumin turns dark brown, the oil is too hot — reduce heat immediately."),
            Step(lesson_id=l.id, order_index=3, step_type="cook_timer",
                 prompt_text="Add chopped onion with a pinch of salt. Cook on medium heat, stirring often, until deep golden-brown and sweet. Don't rush this step; browning builds flavour.",
                 timer_seconds=480,
                 explanation="Slowly browned onions become sweet and form the backbone of the masala.",
                 chef_tip="Salt draws out onion moisture and helps it caramelise faster and more evenly."),
            Step(lesson_id=l.id, order_index=4, step_type="cook_timer",
                 prompt_text="Add ginger-garlic paste and green chilli. Stir until the raw smell disappears and it smells fragrant.",
                 timer_seconds=60,
                 explanation="Cooking out the raw ginger-garlic smell is essential for depth.",
                 chef_tip="If the paste sticks, splash in a tablespoon of water to deglaze the pan."),
            Step(lesson_id=l.id, order_index=5, step_type="cook_timer",
                 prompt_text="Add turmeric, coriander powder and chilli powder. Stir to bloom the spices in the onion base.",
                 timer_seconds=30,
                 explanation="Blooming ground spices in the onion fat unlocks their full flavour.",
                 chef_tip="Add a splash of water if the spices start to catch — you want a thick paste, not burnt powder."),
            Step(lesson_id=l.id, order_index=6, step_type="cook_instruction",
                 prompt_text="Taste and adjust salt. Your masala base is ready! This golden, fragrant base is the foundation for dals, curries and sabzis. Finish with garam masala for 30 seconds before serving your final dish.",
                 explanation="This base is the secret behind restaurant-style Indian cooking.",
                 chef_tip="Make a double batch and freeze in ice-cube trays — future-you will thank you."),
        ])

        # --- India Lesson 4: Dal Tadka Basics (cooking) ---
        l = Lesson(unit_id=india_u2.id, order_index=4, title="Dal Tadka Basics", xp_reward=50, lesson_type="cooking")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="cook_instruction",
                 prompt_text="Rinse 1 cup toor dal (or masoor dal). Add to a pot with 3 cups water, ½ tsp turmeric and ½ tsp salt. Bring to a boil, skim any foam, then simmer covered for 20–25 minutes until soft and mushy. Add water as needed to reach a soupy consistency.",
                 explanation="Soft, mushy dal is the perfect canvas for tadka.",
                 chef_tip="Masoor dal (red lentils) cooks in 10 minutes and needs no soaking — perfect for weeknights."),
            Step(lesson_id=l.id, order_index=2, step_type="cook_timer",
                 prompt_text="While dal simmers, make the tadka: heat 2 tbsp ghee in a small pan. Add 1 tsp mustard seeds and wait for them to pop, then 1 tsp cumin seeds.",
                 timer_seconds=30,
                 explanation="The tadka is where the magic happens — spices blooming in ghee.",
                 chef_tip="Ghee gives the richest flavour, but any neutral oil works."),
            Step(lesson_id=l.id, order_index=3, step_type="cook_timer",
                 prompt_text="Add 2 dried red chillies, 2 cloves garlic (sliced) and a pinch of hing. Fry until garlic is golden.",
                 timer_seconds=30,
                 explanation="Garlic, chilli and hing add smoky heat and savoury depth.",
                 chef_tip="Hing is potent — a tiny pinch goes a long way. Don't skip it if you have it."),
            Step(lesson_id=l.id, order_index=4, step_type="cook_instruction",
                 prompt_text="Pour the sizzling tadka directly over the hot dal. Immediately cover with a lid for 1 minute to trap the aroma. Stir, taste, and adjust salt and lemon juice.",
                 explanation="Pouring hot tadka over dal creates an unforgettable aroma.",
                 chef_tip="A squeeze of lemon at the end brightens the whole pot."),
            Step(lesson_id=l.id, order_index=5, step_type="cook_instruction",
                 prompt_text="Garnish with fresh coriander leaves and serve hot with rice or roti. You just made restaurant-style dal tadka!",
                 explanation="Dal tadka is comfort food at its finest.",
                 chef_tip="Leftovers taste even better the next day — the flavours meld overnight."),
        ])

        # --- India Lesson 5: Perfect Jeera Rice (cooking) ---
        l = Lesson(unit_id=india_u2.id, order_index=5, title="Perfect Jeera Rice", xp_reward=45, lesson_type="cooking")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="cook_instruction",
                 prompt_text="Rinse 1 cup basmati rice under cold water until the water runs mostly clear. Soak for 15 minutes, then drain. Basmati soaking prevents breakage and gives long, fluffy grains.",
                 explanation="Soaking is the secret to separate, non-sticky grains.",
                 chef_tip="Soaking is the secret to separate, non-sticky grains."),
            Step(lesson_id=l.id, order_index=2, step_type="cook_timer",
                 prompt_text="Heat 1 tbsp ghee in a pot. Add 1 tsp cumin seeds and 1 bay leaf. Sizzle until fragrant.",
                 timer_seconds=20,
                 explanation="Cumin and bay leaf perfume the rice from the start.",
                 chef_tip="Cumin is the star of jeera rice — don't skimp on it."),
            Step(lesson_id=l.id, order_index=3, step_type="cook_timer",
                 prompt_text="Add drained rice and stir gently for 1 minute to coat each grain in ghee.",
                 timer_seconds=60,
                 explanation="Coating grains in ghee seals them so they stay separate.",
                 chef_tip="Coating in ghee seals the grains so they stay separate."),
            Step(lesson_id=l.id, order_index=4, step_type="cook_timer",
                 prompt_text="Add 1¾ cups hot water and ½ tsp salt. Bring to a boil, then cover, reduce to low, and simmer. Do not lift the lid.",
                 timer_seconds=720,
                 explanation="Steam cooking with the lid on gives fluffy, even rice.",
                 chef_tip="Lifting the lid releases steam and makes rice mushy — trust the timer."),
            Step(lesson_id=l.id, order_index=5, step_type="cook_instruction",
                 prompt_text="Turn off heat and rest covered for 10 minutes. Fluff gently with a fork, remove the bay leaf, and serve. Perfect jeera rice!",
                 explanation="Resting lets the steam finish cooking the rice evenly.",
                 chef_tip="Resting lets the steam finish cooking the rice evenly."),
        ])

        # ---------------- Country 2: Italy ----------------
        italy = Country(
            name="Italy",
            flag_emoji="🇮🇹",
            description="From pantry staples and slow soffritto to silky pomodoro and the bold simplicity of cacio e pepe — master the soul of Italian cooking.",
            tagline="Simple ingredients, perfect technique — la dolce vita on a plate.",
        )
        db.add(italy)
        db.flush()

        italy_u1 = Unit(
            country_id=italy.id,
            order_index=1,
            title="The Italian Pantry",
            description="Stock your pantry like an Italian nonna: great olive oil, fresh herbs, and the right pasta shapes for every sauce.",
        )
        db.add(italy_u1)
        db.flush()

        italy_u2 = Unit(
            country_id=italy.id,
            order_index=2,
            title="Mother Sauces & Classics",
            description="Master two iconic Italian dishes: a bright, slow-simmered pomodoro and the deceptively simple cacio e pepe.",
        )
        db.add(italy_u2)
        db.flush()

        # --- Italy Lesson 1: Olive Oil, Herbs & Pasta Shapes (quiz) ---
        l = Lesson(unit_id=italy_u1.id, order_index=1, title="Olive Oil, Herbs & Pasta Shapes", xp_reward=20, lesson_type="quiz")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="mcq",
                 prompt_text="What does 'extra virgin' mean for olive oil?",
                 options_json=_j(["It's the most processed", "It's extracted from olives by mechanical means only, with no heat or chemicals", "It means the oil is from extra-large olives", "It means it's blended with other oils"]),
                 correct_answer="It's extracted from olives by mechanical means only, with no heat or chemicals",
                 explanation="Extra virgin is the highest grade — cold-pressed, unrefined, with the most flavour and antioxidants. Use it for finishing, not high-heat frying.",
                 chef_tip="Taste good olive oil on its own — it should be fruity, peppery and grassy."),
            Step(lesson_id=l.id, order_index=2, step_type="mcq",
                 prompt_text="When should you add fresh basil to a tomato sauce?",
                 options_json=_j(["At the start of a long simmer", "At the very end, off the heat", "It makes no difference", "Only as garnish, never in the sauce"]),
                 correct_answer="At the very end, off the heat",
                 explanation="Basil's delicate flavour and bright green colour fade with long cooking. Tear it in at the end for maximum aroma.",
                 chef_tip="Tear basil by hand — cutting bruises the leaves and darkens them."),
            Step(lesson_id=l.id, order_index=3, step_type="match",
                 prompt_text="Match each pasta shape to its description.",
                 options_json=_j([
                     {"left": "Spaghetti", "right": "Long, thin strands"},
                     {"left": "Penne", "right": "Tube-shaped with angled ends"},
                     {"left": "Fusilli", "right": "Twisted spirals"},
                     {"left": "Farfalle", "right": "Bow-tie / butterfly"},
                 ]),
                 correct_answer="",
                 explanation="Shape matters — tubes trap chunky sauces, strands suit silky sauces.",
                 chef_tip="Rigatoni's ridges are sauce magnets — perfect for ragù and baked pasta."),
            Step(lesson_id=l.id, order_index=4, step_type="mcq",
                 prompt_text="Which pasta shape is best for holding a chunky ragù?",
                 options_json=_j(["Spaghetti", "Penne or rigatoni", "Angel hair", "Vermicelli"]),
                 correct_answer="Penne or rigatoni",
                 explanation="Tubes and ridges trap chunky sauce. Thin strands are best for light, silky sauces like cacio e pepe.",
                 chef_tip="Rigatoni's ridges are sauce magnets — perfect for ragù and baked pasta."),
            Step(lesson_id=l.id, order_index=5, step_type="mcq",
                 prompt_text="How salty should pasta water be?",
                 options_json=_j(["Unsalted — salt the sauce instead", "Like seawater — about 1 tbsp salt per litre", "Just a pinch", "It doesn't matter"]),
                 correct_answer="Like seawater — about 1 tbsp salt per litre",
                 explanation="Pasta absorbs seasoned water as it cooks. Well-salted water seasons the pasta from the inside out.",
                 chef_tip="Salt the water after it boils — it dissolves faster and seasons evenly."),
        ])

        # --- Italy Lesson 2: Making Aromatic Soffritto (cooking) ---
        l = Lesson(unit_id=italy_u1.id, order_index=2, title="Making Aromatic Soffritto", xp_reward=40, lesson_type="cooking")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="cook_instruction",
                 prompt_text="Finely dice 1 onion, 1 carrot and 1 celery stalk — all roughly the same size. Mince 2 cloves garlic. This trio is the soffritto, the flavour foundation of Italian cooking.",
                 explanation="Soffritto is the aromatic base for countless Italian dishes.",
                 chef_tip="The finer the dice, the more evenly it cooks and the sweeter the base."),
            Step(lesson_id=l.id, order_index=2, step_type="cook_timer",
                 prompt_text="Heat 2 tbsp olive oil in a heavy pan on medium-low. Add onion, carrot and celery with a pinch of salt. Cook gently until soft and translucent — never browned.",
                 timer_seconds=540,
                 explanation="Gentle cooking makes soffritto sweet, not bitter.",
                 chef_tip="Low and slow is the rule — browning makes soffritto bitter."),
            Step(lesson_id=l.id, order_index=3, step_type="cook_timer",
                 prompt_text="Add garlic and cook for 1 minute until fragrant. Do not let garlic brown.",
                 timer_seconds=60,
                 explanation="Garlic added last stays fragrant without burning.",
                 chef_tip="Garlic burns in seconds — add it last, when the vegetables are almost done."),
            Step(lesson_id=l.id, order_index=4, step_type="cook_instruction",
                 prompt_text="Your soffritto is ready! Use it as the base for pomodoro, ragù, minestrone or risotto. The sweet, aromatic base makes everything taste like it simmered all day.",
                 explanation="Soffritto is the secret to deep Italian flavour.",
                 chef_tip="Soffritto freezes beautifully — make a big batch for future sauces."),
        ])

        # --- Italy Lesson 3: Authentic Pomodoro Sauce (cooking) ---
        l = Lesson(unit_id=italy_u2.id, order_index=3, title="Authentic Pomodoro Sauce", xp_reward=50, lesson_type="cooking")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="cook_instruction",
                 prompt_text="Start with great tomatoes: 800g canned San Marzano tomatoes (crushed by hand) or ripe fresh tomatoes, blanched and peeled. Add 3 tbsp olive oil, 2 sliced garlic cloves, salt, and a pinch of sugar if tomatoes are acidic.",
                 explanation="Great tomatoes are the soul of pomodoro.",
                 chef_tip="San Marzano tomatoes are sweeter and less acidic — worth seeking out."),
            Step(lesson_id=l.id, order_index=2, step_type="cook_timer",
                 prompt_text="Heat olive oil on medium-low. Add garlic and cook for 1 minute until fragrant but not browned.",
                 timer_seconds=60,
                 explanation="Gentle garlic infuses the oil without bitterness.",
                 chef_tip="If garlic browns, the sauce will taste bitter — keep heat gentle."),
            Step(lesson_id=l.id, order_index=3, step_type="cook_timer",
                 prompt_text="Add tomatoes and a pinch of salt. Simmer on low for 25–30 minutes, stirring occasionally, until the oil separates and the sauce thickens.",
                 timer_seconds=1500,
                 explanation="Slow simmering concentrates flavour and sweetens the tomatoes.",
                 chef_tip="Slow simmering concentrates flavour — don't rush it on high heat."),
            Step(lesson_id=l.id, order_index=4, step_type="cook_instruction",
                 prompt_text="Tear in fresh basil, drizzle with your best olive oil, and taste for salt. Serve over pasta with grated Parmesan. Buon appetito!",
                 explanation="Fresh basil and good oil at the end make pomodoro shine.",
                 chef_tip="A splash of pasta water loosens the sauce and helps it cling to pasta."),
        ])

        # --- Italy Lesson 4: Cacio e Pepe Technique (quiz + cooking) ---
        l = Lesson(unit_id=italy_u2.id, order_index=4, title="Cacio e Pepe Technique", xp_reward=55, lesson_type="cooking")
        db.add(l); db.flush()
        db.add_all([
            Step(lesson_id=l.id, order_index=1, step_type="mcq",
                 prompt_text="What are the only three ingredients in authentic cacio e pepe?",
                 options_json=_j(["Tomato, mozzarella, basil", "Pasta, Pecorino Romano cheese, black pepper", "Cream, butter, parmesan", "Onion, pancetta, egg"]),
                 correct_answer="Pasta, Pecorino Romano cheese, black pepper",
                 explanation="Cacio means cheese, pepe means pepper. No cream, no butter — the magic is in the emulsion of cheese, pepper and starchy pasta water.",
                 chef_tip="Pecorino Romano is sharper and saltier than Parmesan — use it for authenticity."),
            Step(lesson_id=l.id, order_index=2, step_type="mcq",
                 prompt_text="Why must you never add cheese directly to a boiling-hot pan?",
                 options_json=_j(["It makes the sauce too thick", "It clumps and turns stringy instead of melting into a silky sauce", "It loses all flavour", "It makes the pasta soggy"]),
                 correct_answer="It clumps and turns stringy instead of melting into a silky sauce",
                 explanation="High heat makes Pecorino seize and clump. The cheese must melt gently in warm pasta water to form a glossy emulsion.",
                 chef_tip="Off the heat, always — let the pasta cool for 30 seconds before adding cheese."),
            Step(lesson_id=l.id, order_index=3, step_type="cook_instruction",
                 prompt_text="Cook 200g tonnarelli or spaghetti in well-salted water until very al dente. Reserve 1 cup of the starchy pasta water before draining — this is liquid gold.",
                 explanation="Starchy pasta water is the key to a silky emulsion.",
                 chef_tip="Starchy water is the key to a silky sauce — never skip reserving it."),
            Step(lesson_id=l.id, order_index=4, step_type="cook_timer",
                 prompt_text="Toast 1 tsp coarsely cracked black pepper in a dry pan for 30 seconds until fragrant. Add a ladle of pasta water and let it simmer.",
                 timer_seconds=30,
                 explanation="Toasted pepper blooms in the pasta water.",
                 chef_tip="Toasted pepper is more aromatic — crack it fresh, don't use pre-ground."),
            Step(lesson_id=l.id, order_index=5, step_type="cook_timer",
                 prompt_text="Off the heat, add drained pasta to the pepper pan. Toss vigorously, adding pasta water gradually. Sprinkle in 80g finely grated Pecorino while tossing constantly until glossy and creamy.",
                 timer_seconds=60,
                 explanation="Constant tossing creates the glossy, creamy emulsion.",
                 chef_tip="Toss, toss, toss — constant motion creates the emulsion."),
            Step(lesson_id=l.id, order_index=6, step_type="cook_instruction",
                 prompt_text="Serve immediately in warm bowls with extra Pecorino and black pepper. Cacio e pepe waits for no one — eat it right away!",
                 explanation="Cacio e pepe is best eaten the second it's made.",
                 chef_tip="Warm your bowls in the oven for 2 minutes so the sauce stays silky."),
        ])

        db.commit()
        print("Seed complete: 2 countries, 4 units, 9 lessons with steps.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
