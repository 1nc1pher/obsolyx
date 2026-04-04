-- =============================================================================
-- Obsolyx – Comprehensive Product Seed Data
-- 180 products across 10 categories with rich JSONB specifications
-- Designed for advanced filtering, full-text search, and pagination testing
-- =============================================================================

-- Clear existing product data (cascades to product_images, cart_items, order_items, etc.)
TRUNCATE products CASCADE;

-- Reset sequence
ALTER SEQUENCE products_product_id_seq RESTART WITH 1;

-- =============================================================================
-- CATEGORY 1: PROCESSORS (20 products)
-- Specs: cores, threads, base_clock, boost_clock, socket, tdp, cache, architecture, integrated_graphics
-- =============================================================================

INSERT INTO products (name, description, base_price, discount_percentage, stock_quantity, category_id, brand, model, specifications, is_active) VALUES

-- AMD Ryzen 9000 series
('AMD Ryzen 9 9950X', '16-core, 32-thread flagship desktop processor with Zen 5 architecture', 649.99, 5, 18, 1, 'AMD', 'Ryzen 9 9950X',
 '{"cores":16,"threads":32,"base_clock":"4.3 GHz","boost_clock":"5.7 GHz","socket":"AM5","tdp":170,"cache":"80 MB","architecture":"Zen 5","integrated_graphics":"Radeon 780M"}', true),

('AMD Ryzen 9 9900X', '12-core, 24-thread high-performance desktop processor', 499.99, 8, 25, 1, 'AMD', 'Ryzen 9 9900X',
 '{"cores":12,"threads":24,"base_clock":"4.4 GHz","boost_clock":"5.6 GHz","socket":"AM5","tdp":120,"cache":"76 MB","architecture":"Zen 5","integrated_graphics":"Radeon 760M"}', true),

('AMD Ryzen 7 9700X', '8-core, 16-thread mainstream performance processor', 349.99, 10, 40, 1, 'AMD', 'Ryzen 7 9700X',
 '{"cores":8,"threads":16,"base_clock":"3.8 GHz","boost_clock":"5.5 GHz","socket":"AM5","tdp":65,"cache":"40 MB","architecture":"Zen 5","integrated_graphics":"Radeon 760M"}', true),

('AMD Ryzen 5 9600X', '6-core, 12-thread mid-range desktop processor', 229.99, 12, 60, 1, 'AMD', 'Ryzen 5 9600X',
 '{"cores":6,"threads":12,"base_clock":"3.9 GHz","boost_clock":"5.4 GHz","socket":"AM5","tdp":65,"cache":"38 MB","architecture":"Zen 5","integrated_graphics":"Radeon 760M"}', true),

('AMD Ryzen 5 7600', '6-core budget-friendly AM5 processor with Zen 4', 179.99, 15, 80, 1, 'AMD', 'Ryzen 5 7600',
 '{"cores":6,"threads":12,"base_clock":"3.8 GHz","boost_clock":"5.1 GHz","socket":"AM5","tdp":65,"cache":"38 MB","architecture":"Zen 4","integrated_graphics":"Radeon 760M"}', true),

('AMD Ryzen 9 7950X3D', '16-core processor with 3D V-Cache for gaming', 549.99, 0, 12, 1, 'AMD', 'Ryzen 9 7950X3D',
 '{"cores":16,"threads":32,"base_clock":"4.2 GHz","boost_clock":"5.7 GHz","socket":"AM5","tdp":120,"cache":"144 MB","architecture":"Zen 4","integrated_graphics":"Radeon 780M"}', true),

('AMD Ryzen 7 7800X3D', '8-core gaming-optimized processor with 3D V-Cache', 399.99, 5, 35, 1, 'AMD', 'Ryzen 7 7800X3D',
 '{"cores":8,"threads":16,"base_clock":"4.2 GHz","boost_clock":"5.0 GHz","socket":"AM5","tdp":120,"cache":"104 MB","architecture":"Zen 4","integrated_graphics":"Radeon 780M"}', true),

('AMD Ryzen 5 5600', 'Excellent value 6-core AM4 processor', 119.99, 20, 100, 1, 'AMD', 'Ryzen 5 5600',
 '{"cores":6,"threads":12,"base_clock":"3.5 GHz","boost_clock":"4.4 GHz","socket":"AM4","tdp":65,"cache":"35 MB","architecture":"Zen 3","integrated_graphics":"None"}', true),

('AMD Ryzen 7 5800X', '8-core AM4 processor for enthusiasts', 199.99, 25, 55, 1, 'AMD', 'Ryzen 7 5800X',
 '{"cores":8,"threads":16,"base_clock":"3.8 GHz","boost_clock":"4.7 GHz","socket":"AM4","tdp":105,"cache":"36 MB","architecture":"Zen 3","integrated_graphics":"None"}', true),

-- Intel Core Ultra / 14th Gen series
('Intel Core Ultra 9 285K', 'Flagship Arrow Lake desktop processor with 24 cores', 629.99, 0, 15, 1, 'Intel', 'Core Ultra 9 285K',
 '{"cores":24,"threads":24,"base_clock":"3.7 GHz","boost_clock":"5.7 GHz","socket":"LGA 1851","tdp":125,"cache":"36 MB","architecture":"Arrow Lake","integrated_graphics":"Intel Arc"}', true),

('Intel Core Ultra 7 265K', 'High-performance Arrow Lake 20-core processor', 429.99, 5, 28, 1, 'Intel', 'Core Ultra 7 265K',
 '{"cores":20,"threads":20,"base_clock":"3.9 GHz","boost_clock":"5.5 GHz","socket":"LGA 1851","tdp":125,"cache":"30 MB","architecture":"Arrow Lake","integrated_graphics":"Intel Arc"}', true),

('Intel Core Ultra 5 245K', 'Mainstream Arrow Lake 14-core processor', 309.99, 8, 45, 1, 'Intel', 'Core Ultra 5 245K',
 '{"cores":14,"threads":14,"base_clock":"4.2 GHz","boost_clock":"5.2 GHz","socket":"LGA 1851","tdp":125,"cache":"26 MB","architecture":"Arrow Lake","integrated_graphics":"Intel Arc"}', true),

('Intel Core i9-14900K', '24-core Raptor Lake Refresh flagship for LGA 1700', 549.99, 10, 20, 1, 'Intel', 'Core i9-14900K',
 '{"cores":24,"threads":32,"base_clock":"3.2 GHz","boost_clock":"6.0 GHz","socket":"LGA 1700","tdp":125,"cache":"36 MB","architecture":"Raptor Lake","integrated_graphics":"Intel UHD 770"}', true),

('Intel Core i7-14700K', '20-core mid-high Raptor Lake Refresh processor', 399.99, 12, 30, 1, 'Intel', 'Core i7-14700K',
 '{"cores":20,"threads":28,"base_clock":"3.4 GHz","boost_clock":"5.6 GHz","socket":"LGA 1700","tdp":125,"cache":"33 MB","architecture":"Raptor Lake","integrated_graphics":"Intel UHD 770"}', true),

('Intel Core i5-14600K', '14-core mainstream Raptor Lake Refresh processor', 289.99, 15, 50, 1, 'Intel', 'Core i5-14600K',
 '{"cores":14,"threads":20,"base_clock":"3.5 GHz","boost_clock":"5.3 GHz","socket":"LGA 1700","tdp":125,"cache":"24 MB","architecture":"Raptor Lake","integrated_graphics":"Intel UHD 770"}', true),

('Intel Core i5-13400F', 'Budget 10-core processor without integrated graphics', 159.99, 18, 75, 1, 'Intel', 'Core i5-13400F',
 '{"cores":10,"threads":16,"base_clock":"2.5 GHz","boost_clock":"4.6 GHz","socket":"LGA 1700","tdp":65,"cache":"20 MB","architecture":"Raptor Lake","integrated_graphics":"None"}', true),

('Intel Core i3-14100F', 'Entry-level 4-core processor for budget builds', 99.99, 0, 90, 1, 'Intel', 'Core i3-14100F',
 '{"cores":4,"threads":8,"base_clock":"3.5 GHz","boost_clock":"4.7 GHz","socket":"LGA 1700","tdp":58,"cache":"12 MB","architecture":"Raptor Lake","integrated_graphics":"None"}', true),

-- Budget / out-of-stock test entries
('AMD Ryzen 3 4100', 'Budget 4-core AM4 processor for basic builds', 69.99, 0, 0, 1, 'AMD', 'Ryzen 3 4100',
 '{"cores":4,"threads":8,"base_clock":"3.8 GHz","boost_clock":"4.0 GHz","socket":"AM4","tdp":65,"cache":"6 MB","architecture":"Zen 2","integrated_graphics":"None"}', true),

('Intel Core i9-13900KS', 'Special edition with highest boost clock — collectors item', 699.99, 0, 3, 1, 'Intel', 'Core i9-13900KS',
 '{"cores":24,"threads":32,"base_clock":"3.2 GHz","boost_clock":"6.0 GHz","socket":"LGA 1700","tdp":150,"cache":"36 MB","architecture":"Raptor Lake","integrated_graphics":"Intel UHD 770"}', true),

('AMD Ryzen 5 8600G', '6-core APU with powerful integrated graphics for compact builds', 249.99, 10, 42, 1, 'AMD', 'Ryzen 5 8600G',
 '{"cores":6,"threads":12,"base_clock":"4.3 GHz","boost_clock":"5.0 GHz","socket":"AM5","tdp":65,"cache":"22 MB","architecture":"Zen 4","integrated_graphics":"Radeon 760M"}', true),

-- =============================================================================
-- CATEGORY 2: GRAPHICS CARDS (22 products)
-- Specs: vram, memory_type, cuda_cores/stream_processors, boost_clock, tdp, ray_tracing, interface, length_mm
-- =============================================================================

('NVIDIA GeForce RTX 5090', 'Flagship next-gen GPU with 32GB GDDR7 — ultimate 4K gaming', 1999.99, 0, 5, 2, 'NVIDIA', 'RTX 5090',
 '{"vram":"32 GB","memory_type":"GDDR7","cuda_cores":21760,"boost_clock":"2.4 GHz","tdp":450,"ray_tracing":true,"interface":"PCIe 5.0 x16","length_mm":336}', true),

('NVIDIA GeForce RTX 5080', 'High-end GPU with 16GB GDDR7 for enthusiast gaming', 999.99, 0, 12, 2, 'NVIDIA', 'RTX 5080',
 '{"vram":"16 GB","memory_type":"GDDR7","cuda_cores":10752,"boost_clock":"2.6 GHz","tdp":360,"ray_tracing":true,"interface":"PCIe 5.0 x16","length_mm":304}', true),

('NVIDIA GeForce RTX 5070 Ti', 'Upper-mid GPU with 16GB GDDR7', 749.99, 5, 20, 2, 'NVIDIA', 'RTX 5070 Ti',
 '{"vram":"16 GB","memory_type":"GDDR7","cuda_cores":8960,"boost_clock":"2.5 GHz","tdp":300,"ray_tracing":true,"interface":"PCIe 5.0 x16","length_mm":300}', true),

('NVIDIA GeForce RTX 5070', 'Mid-range GDDR7 GPU rivaling last-gen flagships', 549.99, 8, 35, 2, 'NVIDIA', 'RTX 5070',
 '{"vram":"12 GB","memory_type":"GDDR7","cuda_cores":6144,"boost_clock":"2.5 GHz","tdp":250,"ray_tracing":true,"interface":"PCIe 5.0 x16","length_mm":267}', true),

('NVIDIA GeForce RTX 4090', '24GB GDDR6X flagship — top-tier 4K and content creation', 1599.99, 5, 8, 2, 'NVIDIA', 'RTX 4090',
 '{"vram":"24 GB","memory_type":"GDDR6X","cuda_cores":16384,"boost_clock":"2.52 GHz","tdp":450,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":336}', true),

('NVIDIA GeForce RTX 4080 Super', '16GB GDDR6X high-end GPU', 979.99, 10, 15, 2, 'NVIDIA', 'RTX 4080 Super',
 '{"vram":"16 GB","memory_type":"GDDR6X","cuda_cores":10240,"boost_clock":"2.55 GHz","tdp":320,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":304}', true),

('NVIDIA GeForce RTX 4070 Ti Super', '16GB sweet-spot GPU for 1440p gaming', 799.99, 8, 22, 2, 'NVIDIA', 'RTX 4070 Ti Super',
 '{"vram":"16 GB","memory_type":"GDDR6X","cuda_cores":8448,"boost_clock":"2.61 GHz","tdp":285,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":300}', true),

('NVIDIA GeForce RTX 4070 Super', '12GB great value for 1440p gaming', 599.99, 12, 30, 2, 'NVIDIA', 'RTX 4070 Super',
 '{"vram":"12 GB","memory_type":"GDDR6X","cuda_cores":7168,"boost_clock":"2.48 GHz","tdp":220,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":267}', true),

('NVIDIA GeForce RTX 4060 Ti 16GB', '16GB variant of the popular mid-range GPU', 449.99, 15, 40, 2, 'NVIDIA', 'RTX 4060 Ti 16GB',
 '{"vram":"16 GB","memory_type":"GDDR6","cuda_cores":4352,"boost_clock":"2.54 GHz","tdp":165,"ray_tracing":true,"interface":"PCIe 4.0 x8","length_mm":240}', true),

('NVIDIA GeForce RTX 4060', '8GB entry-level ray tracing GPU', 299.99, 10, 55, 2, 'NVIDIA', 'RTX 4060',
 '{"vram":"8 GB","memory_type":"GDDR6","cuda_cores":3072,"boost_clock":"2.46 GHz","tdp":115,"ray_tracing":true,"interface":"PCIe 4.0 x8","length_mm":240}', true),

-- AMD GPUs
('AMD Radeon RX 9070 XT', 'RDNA 4 flagship with 16GB GDDR6', 649.99, 0, 18, 2, 'AMD', 'RX 9070 XT',
 '{"vram":"16 GB","memory_type":"GDDR6","stream_processors":4096,"boost_clock":"2.95 GHz","tdp":300,"ray_tracing":true,"interface":"PCIe 5.0 x16","length_mm":276}', true),

('AMD Radeon RX 9070', 'RDNA 4 mid-range competitive GPU', 549.99, 5, 25, 2, 'AMD', 'RX 9070',
 '{"vram":"16 GB","memory_type":"GDDR6","stream_processors":3584,"boost_clock":"2.75 GHz","tdp":250,"ray_tracing":true,"interface":"PCIe 5.0 x16","length_mm":267}', true),

('AMD Radeon RX 7900 XTX', '24GB RDNA 3 flagship GPU', 899.99, 12, 14, 2, 'AMD', 'RX 7900 XTX',
 '{"vram":"24 GB","memory_type":"GDDR6","stream_processors":6144,"boost_clock":"2.5 GHz","tdp":355,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":287}', true),

('AMD Radeon RX 7900 XT', '20GB high-performance RDNA 3 GPU', 749.99, 15, 19, 2, 'AMD', 'RX 7900 XT',
 '{"vram":"20 GB","memory_type":"GDDR6","stream_processors":5376,"boost_clock":"2.4 GHz","tdp":315,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":276}', true),

('AMD Radeon RX 7800 XT', '16GB excellent 1440p RDNA 3 card', 479.99, 10, 28, 2, 'AMD', 'RX 7800 XT',
 '{"vram":"16 GB","memory_type":"GDDR6","stream_processors":3840,"boost_clock":"2.43 GHz","tdp":263,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":267}', true),

('AMD Radeon RX 7700 XT', '12GB mid-range RDNA 3 gaming GPU', 399.99, 8, 32, 2, 'AMD', 'RX 7700 XT',
 '{"vram":"12 GB","memory_type":"GDDR6","stream_processors":3456,"boost_clock":"2.17 GHz","tdp":245,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":267}', true),

('AMD Radeon RX 7600 XT', '16GB budget-friendly RDNA 3 GPU', 329.99, 5, 45, 2, 'AMD', 'RX 7600 XT',
 '{"vram":"16 GB","memory_type":"GDDR6","stream_processors":2048,"boost_clock":"2.76 GHz","tdp":150,"ray_tracing":true,"interface":"PCIe 4.0 x8","length_mm":240}', true),

('AMD Radeon RX 7600', '8GB entry-level RDNA 3 GPU', 249.99, 15, 60, 2, 'AMD', 'RX 7600',
 '{"vram":"8 GB","memory_type":"GDDR6","stream_processors":2048,"boost_clock":"2.66 GHz","tdp":165,"ray_tracing":true,"interface":"PCIe 4.0 x8","length_mm":240}', true),

-- Intel Arc
('Intel Arc B580', 'Budget-oriented 12GB GPU with AV1 encoding', 249.99, 0, 50, 2, 'Intel', 'Arc B580',
 '{"vram":"12 GB","memory_type":"GDDR6","xe_cores":20,"boost_clock":"2.67 GHz","tdp":150,"ray_tracing":true,"interface":"PCIe 4.0 x8","length_mm":267}', true),

('Intel Arc A770 16GB', '16GB Intel discrete GPU for 1080p gaming', 299.99, 20, 38, 2, 'Intel', 'Arc A770',
 '{"vram":"16 GB","memory_type":"GDDR6","xe_cores":32,"boost_clock":"2.1 GHz","tdp":225,"ray_tracing":true,"interface":"PCIe 4.0 x16","length_mm":267}', true),

-- Budget / out-of-stock
('NVIDIA GeForce GTX 1650', 'Legacy 4GB budget card for esports', 149.99, 0, 0, 2, 'NVIDIA', 'GTX 1650',
 '{"vram":"4 GB","memory_type":"GDDR6","cuda_cores":896,"boost_clock":"1.59 GHz","tdp":75,"ray_tracing":false,"interface":"PCIe 3.0 x16","length_mm":200}', true),

('AMD Radeon RX 6500 XT', 'Ultra-budget 4GB RDNA 2 card', 129.99, 0, 0, 2, 'AMD', 'RX 6500 XT',
 '{"vram":"4 GB","memory_type":"GDDR6","stream_processors":1024,"boost_clock":"2.82 GHz","tdp":107,"ray_tracing":false,"interface":"PCIe 4.0 x4","length_mm":200}', false),

-- =============================================================================
-- CATEGORY 3: MEMORY / RAM (18 products)
-- Specs: capacity, speed, type, latency, voltage, modules, rgb, ecc
-- =============================================================================

('Corsair Vengeance DDR5-6000 32GB', '32GB (2x16GB) DDR5-6000 CL30 — AMD EXPO optimized', 134.99, 10, 65, 3, 'Corsair', 'Vengeance DDR5',
 '{"capacity":"32 GB","speed":6000,"type":"DDR5","latency":"CL30","voltage":"1.35V","modules":2,"rgb":false,"ecc":false}', true),

('Corsair Vengeance RGB DDR5-6400 32GB', '32GB (2x16GB) DDR5-6400 CL32 with dynamic RGB', 159.99, 5, 50, 3, 'Corsair', 'Vengeance RGB DDR5',
 '{"capacity":"32 GB","speed":6400,"type":"DDR5","latency":"CL32","voltage":"1.4V","modules":2,"rgb":true,"ecc":false}', true),

('Corsair Dominator Titanium DDR5-7200 32GB', '32GB (2x16GB) DDR5-7200 CL34 premium kit', 249.99, 0, 15, 3, 'Corsair', 'Dominator Titanium',
 '{"capacity":"32 GB","speed":7200,"type":"DDR5","latency":"CL34","voltage":"1.4V","modules":2,"rgb":true,"ecc":false}', true),

('G.Skill Trident Z5 RGB DDR5-6400 64GB', '64GB (2x32GB) DDR5-6400 CL32 flagship kit', 249.99, 8, 22, 3, 'G.Skill', 'Trident Z5 RGB',
 '{"capacity":"64 GB","speed":6400,"type":"DDR5","latency":"CL32","voltage":"1.4V","modules":2,"rgb":true,"ecc":false}', true),

('G.Skill Trident Z5 DDR5-6000 32GB', '32GB (2x16GB) DDR5-6000 CL30 low-profile kit', 129.99, 12, 55, 3, 'G.Skill', 'Trident Z5',
 '{"capacity":"32 GB","speed":6000,"type":"DDR5","latency":"CL30","voltage":"1.35V","modules":2,"rgb":false,"ecc":false}', true),

('G.Skill Trident Z5 Neo DDR5-6000 32GB', '32GB (2x16GB) AMD-optimized DDR5-6000 CL30', 139.99, 10, 48, 3, 'G.Skill', 'Trident Z5 Neo',
 '{"capacity":"32 GB","speed":6000,"type":"DDR5","latency":"CL30","voltage":"1.35V","modules":2,"rgb":true,"ecc":false}', true),

('Kingston Fury Beast DDR5-5600 32GB', '32GB (2x16GB) DDR5-5600 CL36 value kit', 99.99, 15, 80, 3, 'Kingston', 'Fury Beast DDR5',
 '{"capacity":"32 GB","speed":5600,"type":"DDR5","latency":"CL36","voltage":"1.25V","modules":2,"rgb":false,"ecc":false}', true),

('Kingston Fury Beast DDR5-6000 64GB', '64GB (2x32GB) DDR5-6000 CL30', 199.99, 5, 30, 3, 'Kingston', 'Fury Beast DDR5 64GB',
 '{"capacity":"64 GB","speed":6000,"type":"DDR5","latency":"CL30","voltage":"1.35V","modules":2,"rgb":false,"ecc":false}', true),

('Kingston Fury Renegade DDR5-7200 32GB', '32GB (2x16GB) DDR5-7200 CL34 extreme speed', 219.99, 0, 18, 3, 'Kingston', 'Fury Renegade DDR5',
 '{"capacity":"32 GB","speed":7200,"type":"DDR5","latency":"CL34","voltage":"1.45V","modules":2,"rgb":false,"ecc":false}', true),

('Crucial DDR5-4800 16GB', '16GB (1x16GB) DDR5-4800 CL40 basic JEDEC memory', 44.99, 0, 120, 3, 'Crucial', 'DDR5-4800',
 '{"capacity":"16 GB","speed":4800,"type":"DDR5","latency":"CL40","voltage":"1.1V","modules":1,"rgb":false,"ecc":false}', true),

('Crucial DDR5-5600 32GB', '32GB (2x16GB) DDR5-5600 CL46 mainstream kit', 89.99, 10, 70, 3, 'Crucial', 'DDR5-5600',
 '{"capacity":"32 GB","speed":5600,"type":"DDR5","latency":"CL46","voltage":"1.1V","modules":2,"rgb":false,"ecc":false}', true),

('TeamGroup T-Force Delta RGB DDR5-6000 32GB', '32GB (2x16GB) DDR5-6000 CL30 with full-bar RGB', 139.99, 8, 40, 3, 'TeamGroup', 'T-Force Delta RGB',
 '{"capacity":"32 GB","speed":6000,"type":"DDR5","latency":"CL30","voltage":"1.35V","modules":2,"rgb":true,"ecc":false}', true),

-- DDR4 legacy
('Corsair Vengeance LPX DDR4-3200 16GB', '16GB (2x8GB) DDR4-3200 CL16 — best-selling DDR4 kit', 39.99, 20, 150, 3, 'Corsair', 'Vengeance LPX DDR4',
 '{"capacity":"16 GB","speed":3200,"type":"DDR4","latency":"CL16","voltage":"1.35V","modules":2,"rgb":false,"ecc":false}', true),

('Corsair Vengeance LPX DDR4-3600 32GB', '32GB (2x16GB) DDR4-3600 CL18', 69.99, 15, 90, 3, 'Corsair', 'Vengeance LPX 32GB',
 '{"capacity":"32 GB","speed":3600,"type":"DDR4","latency":"CL18","voltage":"1.35V","modules":2,"rgb":false,"ecc":false}', true),

('G.Skill Ripjaws V DDR4-3600 16GB', '16GB (2x8GB) DDR4-3600 CL16', 44.99, 10, 100, 3, 'G.Skill', 'Ripjaws V DDR4',
 '{"capacity":"16 GB","speed":3600,"type":"DDR4","latency":"CL16","voltage":"1.35V","modules":2,"rgb":false,"ecc":false}', true),

-- ECC / Server
('Kingston Server Premier DDR5-4800 ECC 32GB', '32GB DDR5-4800 ECC Registered for workstations', 179.99, 0, 25, 3, 'Kingston', 'Server Premier ECC',
 '{"capacity":"32 GB","speed":4800,"type":"DDR5","latency":"CL40","voltage":"1.1V","modules":1,"rgb":false,"ecc":true}', true),

('Crucial Pro DDR5-5600 48GB', '48GB (2x24GB) DDR5-5600 CL46 non-binary kit', 159.99, 5, 35, 3, 'Crucial', 'Pro DDR5 48GB',
 '{"capacity":"48 GB","speed":5600,"type":"DDR5","latency":"CL46","voltage":"1.1V","modules":2,"rgb":false,"ecc":false}', true),

-- Out of stock
('G.Skill Trident Z Royal DDR4-4000 32GB', '32GB (2x16GB) DDR4-4000 CL16 crystal-top luxury kit', 199.99, 0, 0, 3, 'G.Skill', 'Trident Z Royal',
 '{"capacity":"32 GB","speed":4000,"type":"DDR4","latency":"CL16","voltage":"1.4V","modules":2,"rgb":true,"ecc":false}', true),

-- =============================================================================
-- CATEGORY 4: STORAGE (18 products)
-- Specs: capacity, type, interface, form_factor, read_speed, write_speed, endurance_tbw, cache
-- =============================================================================

('Samsung 990 Pro 2TB', 'PCIe 4.0 NVMe M.2 SSD — top-tier sequential performance', 179.99, 10, 50, 4, 'Samsung', '990 Pro',
 '{"capacity":"2 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7450 MB/s","write_speed":"6900 MB/s","endurance_tbw":1200,"cache":"2 GB LPDDR4"}', true),

('Samsung 990 Pro 4TB', 'Massive 4TB PCIe 4.0 NVMe SSD', 329.99, 5, 25, 4, 'Samsung', '990 Pro 4TB',
 '{"capacity":"4 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7450 MB/s","write_speed":"6900 MB/s","endurance_tbw":2400,"cache":"4 GB LPDDR4"}', true),

('Samsung 990 EVO Plus 2TB', 'PCIe 5.0 x2 value NVMe SSD', 149.99, 8, 60, 4, 'Samsung', '990 EVO Plus',
 '{"capacity":"2 TB","type":"NVMe SSD","interface":"PCIe 5.0 x2","form_factor":"M.2 2280","read_speed":"7250 MB/s","write_speed":"6300 MB/s","endurance_tbw":1200,"cache":"1 GB LPDDR4"}', true),

('Samsung 870 EVO 1TB', 'SATA III SSD — reliable mainstream storage', 89.99, 15, 80, 4, 'Samsung', '870 EVO',
 '{"capacity":"1 TB","type":"SATA SSD","interface":"SATA III","form_factor":"2.5 inch","read_speed":"560 MB/s","write_speed":"530 MB/s","endurance_tbw":600,"cache":"1 GB LPDDR4"}', true),

('WD Black SN850X 2TB', 'PCIe 4.0 NVMe M.2 SSD — PS5 compatible with heatsink', 169.99, 12, 45, 4, 'Western Digital', 'SN850X',
 '{"capacity":"2 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7300 MB/s","write_speed":"6600 MB/s","endurance_tbw":1200,"cache":"2 GB DDR4"}', true),

('WD Black SN850X 4TB', 'Massive 4TB PCIe Gen4 NVMe', 349.99, 0, 20, 4, 'Western Digital', 'SN850X 4TB',
 '{"capacity":"4 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7300 MB/s","write_speed":"6600 MB/s","endurance_tbw":2400,"cache":"4 GB DDR4"}', true),

('WD Blue SN580 1TB', 'Budget PCIe 4.0 NVMe SSD', 64.99, 10, 100, 4, 'Western Digital', 'SN580',
 '{"capacity":"1 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"4150 MB/s","write_speed":"4150 MB/s","endurance_tbw":600,"cache":"None"}', true),

('Crucial T700 2TB', 'PCIe 5.0 NVMe M.2 SSD — blazing fast Gen5 speeds', 249.99, 5, 30, 4, 'Crucial', 'T700',
 '{"capacity":"2 TB","type":"NVMe SSD","interface":"PCIe 5.0 x4","form_factor":"M.2 2280","read_speed":"12400 MB/s","write_speed":"11800 MB/s","endurance_tbw":1200,"cache":"2 GB LPDDR4"}', true),

('Crucial T500 2TB', 'PCIe 4.0 NVMe M.2 SSD with heatsink', 139.99, 15, 55, 4, 'Crucial', 'T500',
 '{"capacity":"2 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7400 MB/s","write_speed":"7000 MB/s","endurance_tbw":1200,"cache":"2 GB LPDDR4"}', true),

('Crucial P3 Plus 1TB', 'Budget PCIe 4.0 NVMe M.2 SSD', 54.99, 0, 110, 4, 'Crucial', 'P3 Plus',
 '{"capacity":"1 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"5000 MB/s","write_speed":"3600 MB/s","endurance_tbw":220,"cache":"None"}', true),

('Kingston KC3000 2TB', 'PCIe 4.0 NVMe M.2 SSD with high endurance', 159.99, 8, 40, 4, 'Kingston', 'KC3000',
 '{"capacity":"2 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7000 MB/s","write_speed":"7000 MB/s","endurance_tbw":1600,"cache":"None"}', true),

('Kingston NV2 1TB', 'Budget PCIe 4.0 NVMe SSD', 49.99, 5, 130, 4, 'Kingston', 'NV2',
 '{"capacity":"1 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"3500 MB/s","write_speed":"2100 MB/s","endurance_tbw":320,"cache":"None"}', true),

('Seagate FireCuda 530 2TB', 'PCIe 4.0 NVMe SSD with 5-year rescue data recovery', 179.99, 10, 35, 4, 'Seagate', 'FireCuda 530',
 '{"capacity":"2 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7300 MB/s","write_speed":"6900 MB/s","endurance_tbw":2550,"cache":"None"}', true),

-- HDDs for mass storage
('Seagate Barracuda 4TB', '4TB 5400RPM SATA HDD — bulk data storage', 79.99, 0, 70, 4, 'Seagate', 'Barracuda 4TB',
 '{"capacity":"4 TB","type":"HDD","interface":"SATA III","form_factor":"3.5 inch","read_speed":"190 MB/s","write_speed":"190 MB/s","endurance_tbw":null,"cache":"256 MB"}', true),

('Seagate IronWolf 8TB', '8TB 7200RPM NAS HDD for multi-bay NAS systems', 189.99, 5, 30, 4, 'Seagate', 'IronWolf 8TB',
 '{"capacity":"8 TB","type":"HDD","interface":"SATA III","form_factor":"3.5 inch","read_speed":"210 MB/s","write_speed":"210 MB/s","endurance_tbw":null,"cache":"256 MB"}', true),

('WD Red Plus 6TB', '6TB 5640RPM NAS-optimized HDD', 139.99, 8, 40, 4, 'Western Digital', 'Red Plus 6TB',
 '{"capacity":"6 TB","type":"HDD","interface":"SATA III","form_factor":"3.5 inch","read_speed":"185 MB/s","write_speed":"185 MB/s","endurance_tbw":null,"cache":"256 MB"}', true),

-- Out of stock
('Samsung 980 Pro 1TB', 'Legacy PCIe 4.0 NVMe SSD — discontinued', 99.99, 25, 0, 4, 'Samsung', '980 Pro',
 '{"capacity":"1 TB","type":"NVMe SSD","interface":"PCIe 4.0 x4","form_factor":"M.2 2280","read_speed":"7000 MB/s","write_speed":"5000 MB/s","endurance_tbw":600,"cache":"1 GB LPDDR4"}', true),

('Crucial BX500 480GB', 'Ultra-budget SATA SSD', 34.99, 0, 0, 4, 'Crucial', 'BX500 480GB',
 '{"capacity":"480 GB","type":"SATA SSD","interface":"SATA III","form_factor":"2.5 inch","read_speed":"540 MB/s","write_speed":"500 MB/s","endurance_tbw":120,"cache":"None"}', false),

-- =============================================================================
-- CATEGORY 5: MOTHERBOARDS (20 products)
-- Specs: socket, chipset, form_factor, max_memory, memory_slots, memory_type, pcie_slots, m2_slots, wifi, usb_ports, audio_codec
-- =============================================================================

-- AM5 boards
('ASUS ROG Crosshair X870E Hero', 'Flagship AM5 motherboard with Thunderbolt 4 and Wi-Fi 7', 699.99, 0, 10, 5, 'ASUS', 'ROG Crosshair X870E Hero',
 '{"socket":"AM5","chipset":"X870E","form_factor":"ATX","max_memory":"256 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":3,"m2_slots":5,"wifi":"Wi-Fi 7","usb_ports":14,"audio_codec":"ALC4082"}', true),

('ASUS ROG Strix X670E-E Gaming', 'High-end AM5 ATX board with PCIe 5.0 and Wi-Fi 6E', 449.99, 10, 18, 5, 'ASUS', 'ROG Strix X670E-E',
 '{"socket":"AM5","chipset":"X670E","form_factor":"ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":3,"m2_slots":4,"wifi":"Wi-Fi 6E","usb_ports":12,"audio_codec":"ALC4080"}', true),

('MSI MAG X870 Tomahawk WiFi', 'Solid mid-range AM5 ATX motherboard', 299.99, 5, 30, 5, 'MSI', 'MAG X870 Tomahawk',
 '{"socket":"AM5","chipset":"X870","form_factor":"ATX","max_memory":"256 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":2,"m2_slots":4,"wifi":"Wi-Fi 7","usb_ports":11,"audio_codec":"ALC4080"}', true),

('Gigabyte B650 Aorus Elite AX', 'Value AM5 motherboard with Wi-Fi 6E', 199.99, 12, 45, 5, 'Gigabyte', 'B650 Aorus Elite AX',
 '{"socket":"AM5","chipset":"B650","form_factor":"ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":2,"m2_slots":3,"wifi":"Wi-Fi 6E","usb_ports":9,"audio_codec":"ALC897"}', true),

('ASRock B650M-HDV/M.2', 'Budget micro-ATX AM5 motherboard', 109.99, 0, 60, 5, 'ASRock', 'B650M-HDV',
 '{"socket":"AM5","chipset":"B650","form_factor":"Micro-ATX","max_memory":"64 GB","memory_slots":2,"memory_type":"DDR5","pcie_slots":1,"m2_slots":1,"wifi":"None","usb_ports":6,"audio_codec":"ALC897"}', true),

('ASUS ROG Strix B650E-I Gaming', 'Mini-ITX AM5 board for compact builds', 299.99, 8, 22, 5, 'ASUS', 'ROG Strix B650E-I',
 '{"socket":"AM5","chipset":"B650E","form_factor":"Mini-ITX","max_memory":"64 GB","memory_slots":2,"memory_type":"DDR5","pcie_slots":1,"m2_slots":2,"wifi":"Wi-Fi 6E","usb_ports":8,"audio_codec":"ALC4080"}', true),

-- LGA 1851 (Arrow Lake)
('MSI MEG Z890 Ace', 'Premium LGA 1851 motherboard for Intel Arrow Lake', 599.99, 0, 12, 5, 'MSI', 'MEG Z890 Ace',
 '{"socket":"LGA 1851","chipset":"Z890","form_factor":"ATX","max_memory":"256 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":3,"m2_slots":5,"wifi":"Wi-Fi 7","usb_ports":14,"audio_codec":"ALC4082"}', true),

('ASUS ROG Maximus Z890 Hero', 'Flagship Z890 board with AI overclocking', 649.99, 5, 8, 5, 'ASUS', 'ROG Maximus Z890 Hero',
 '{"socket":"LGA 1851","chipset":"Z890","form_factor":"ATX","max_memory":"256 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":3,"m2_slots":5,"wifi":"Wi-Fi 7","usb_ports":16,"audio_codec":"ALC4082"}', true),

('Gigabyte Z890 Aorus Master', 'High-end Z890 with twin Thunderbolt 4', 479.99, 8, 15, 5, 'Gigabyte', 'Z890 Aorus Master',
 '{"socket":"LGA 1851","chipset":"Z890","form_factor":"ATX","max_memory":"256 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":3,"m2_slots":4,"wifi":"Wi-Fi 7","usb_ports":13,"audio_codec":"ALC4082"}', true),

-- LGA 1700 (12th/13th/14th Gen)
('MSI MPG Z790 Carbon WiFi', 'Premium Z790 ATX board with Wi-Fi 6E', 369.99, 15, 20, 5, 'MSI', 'MPG Z790 Carbon',
 '{"socket":"LGA 1700","chipset":"Z790","form_factor":"ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":3,"m2_slots":5,"wifi":"Wi-Fi 6E","usb_ports":12,"audio_codec":"ALC4080"}', true),

('ASUS TUF Gaming B760M-Plus WiFi', 'Budget-friendly LGA 1700 micro-ATX', 169.99, 10, 40, 5, 'ASUS', 'TUF B760M-Plus',
 '{"socket":"LGA 1700","chipset":"B760","form_factor":"Micro-ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":2,"m2_slots":2,"wifi":"Wi-Fi 6","usb_ports":8,"audio_codec":"ALC897"}', true),

('Gigabyte B760M DS3H', 'Entry-level LGA 1700 micro-ATX board', 99.99, 0, 70, 5, 'Gigabyte', 'B760M DS3H',
 '{"socket":"LGA 1700","chipset":"B760","form_factor":"Micro-ATX","max_memory":"128 GB","memory_slots":2,"memory_type":"DDR5","pcie_slots":1,"m2_slots":2,"wifi":"None","usb_ports":6,"audio_codec":"ALC897"}', true),

('ASRock Z790 Taichi', 'Enthusiast Z790 flagship with 24+1+2 power phases', 499.99, 5, 12, 5, 'ASRock', 'Z790 Taichi',
 '{"socket":"LGA 1700","chipset":"Z790","form_factor":"ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":3,"m2_slots":4,"wifi":"Wi-Fi 6E","usb_ports":13,"audio_codec":"ALC4082"}', true),

-- AM4 legacy
('MSI B550-A Pro', 'Reliable mid-range AM4 ATX motherboard', 109.99, 20, 50, 5, 'MSI', 'B550-A Pro',
 '{"socket":"AM4","chipset":"B550","form_factor":"ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR4","pcie_slots":2,"m2_slots":2,"wifi":"None","usb_ports":8,"audio_codec":"ALC892"}', true),

('Gigabyte B550M DS3H', 'Budget micro-ATX AM4 board', 79.99, 15, 65, 5, 'Gigabyte', 'B550M DS3H',
 '{"socket":"AM4","chipset":"B550","form_factor":"Micro-ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR4","pcie_slots":1,"m2_slots":2,"wifi":"None","usb_ports":6,"audio_codec":"ALC887"}', true),

('ASUS ROG Strix X570-E Gaming', 'High-end AM4 board for Ryzen 5000', 249.99, 25, 15, 5, 'ASUS', 'ROG Strix X570-E',
 '{"socket":"AM4","chipset":"X570","form_factor":"ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR4","pcie_slots":3,"m2_slots":2,"wifi":"Wi-Fi 6","usb_ports":12,"audio_codec":"ALC1220"}', true),

-- Out of stock
('ASUS ROG Maximus Z790 Extreme', 'Ultra-premium Z790 EATX board — limited run', 799.99, 0, 0, 5, 'ASUS', 'ROG Maximus Z790 Extreme',
 '{"socket":"LGA 1700","chipset":"Z790","form_factor":"E-ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR5","pcie_slots":4,"m2_slots":5,"wifi":"Wi-Fi 6E","usb_ports":16,"audio_codec":"ALC4082"}', true),

-- DDR4 Intel legacy
('MSI PRO B660M-A DDR4', 'Budget LGA 1700 board supporting DDR4', 119.99, 10, 55, 5, 'MSI', 'PRO B660M-A DDR4',
 '{"socket":"LGA 1700","chipset":"B660","form_factor":"Micro-ATX","max_memory":"128 GB","memory_slots":4,"memory_type":"DDR4","pcie_slots":1,"m2_slots":2,"wifi":"None","usb_ports":8,"audio_codec":"ALC897"}', true),

-- Mini-ITX Intel
('Gigabyte Z890I Aorus Ultra', 'Mini-ITX Z890 for compact Arrow Lake builds', 349.99, 0, 20, 5, 'Gigabyte', 'Z890I Aorus Ultra',
 '{"socket":"LGA 1851","chipset":"Z890","form_factor":"Mini-ITX","max_memory":"96 GB","memory_slots":2,"memory_type":"DDR5","pcie_slots":1,"m2_slots":2,"wifi":"Wi-Fi 7","usb_ports":9,"audio_codec":"ALC4080"}', true),

-- =============================================================================
-- CATEGORY 6: POWER SUPPLIES (16 products)
-- Specs: wattage, efficiency, modular, fan_size, form_factor, protections, warranty_years, cable_type
-- =============================================================================

('Corsair RM1000x 2024', '1000W 80+ Gold fully modular ATX 3.1 PSU', 189.99, 5, 30, 6, 'Corsair', 'RM1000x',
 '{"wattage":1000,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"ATX 3.1 / 12V-2x6"}', true),

('Corsair RM850x 2024', '850W 80+ Gold fully modular ATX 3.1 PSU', 149.99, 8, 45, 6, 'Corsair', 'RM850x',
 '{"wattage":850,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"ATX 3.1 / 12V-2x6"}', true),

('Corsair SF750 Platinum', '750W 80+ Platinum SFX PSU for compact builds', 179.99, 0, 20, 6, 'Corsair', 'SF750',
 '{"wattage":750,"efficiency":"80+ Platinum","modular":"Fully Modular","fan_size":"92mm","form_factor":"SFX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":7,"cable_type":"Standard"}', true),

('Seasonic Prime TX-1300', '1300W 80+ Titanium flagship PSU', 399.99, 0, 8, 6, 'Seasonic', 'Prime TX-1300',
 '{"wattage":1300,"efficiency":"80+ Titanium","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP/OPP","warranty_years":12,"cable_type":"ATX 3.0 / 12VHPWR"}', true),

('Seasonic Focus GX-850', '850W 80+ Gold fully modular PSU', 129.99, 10, 40, 6, 'Seasonic', 'Focus GX-850',
 '{"wattage":850,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"120mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"Standard"}', true),

('Seasonic Focus GX-650', '650W 80+ Gold compact PSU', 89.99, 5, 55, 6, 'Seasonic', 'Focus GX-650',
 '{"wattage":650,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"120mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"Standard"}', true),

('be quiet! Dark Power Pro 13 1300W', '1300W 80+ Titanium PSU with silent operation', 389.99, 5, 6, 6, 'be quiet!', 'Dark Power Pro 13',
 '{"wattage":1300,"efficiency":"80+ Titanium","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP/SIP","warranty_years":10,"cable_type":"ATX 3.0 / 12VHPWR"}', true),

('be quiet! Straight Power 12 850W', '850W 80+ Platinum ultra-quiet PSU', 159.99, 8, 25, 6, 'be quiet!', 'Straight Power 12',
 '{"wattage":850,"efficiency":"80+ Platinum","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"ATX 3.0 / 12VHPWR"}', true),

('be quiet! Pure Power 12 M 650W', '650W 80+ Gold modular PSU — great value', 89.99, 12, 50, 6, 'be quiet!', 'Pure Power 12 M',
 '{"wattage":650,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"120mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":5,"cable_type":"Standard"}', true),

('Thermaltake Toughpower GF3 1000W', '1000W 80+ Gold ATX 3.0 PSU with native 12VHPWR', 169.99, 10, 35, 6, 'Thermaltake', 'Toughpower GF3 1000W',
 '{"wattage":1000,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"140mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"ATX 3.0 / 12VHPWR"}', true),

('Thermaltake Smart 500W', '500W 80+ budget PSU', 39.99, 0, 90, 6, 'Thermaltake', 'Smart 500W',
 '{"wattage":500,"efficiency":"80+ White","modular":"Non-Modular","fan_size":"120mm","form_factor":"ATX","protections":"OVP/UVP/SCP","warranty_years":3,"cable_type":"Standard"}', true),

('EVGA SuperNOVA 850 G7', '850W 80+ Gold fully modular PSU', 139.99, 15, 30, 6, 'EVGA', 'SuperNOVA 850 G7',
 '{"wattage":850,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"Standard"}', true),

('EVGA SuperNOVA 650 G7', '650W 80+ Gold compact modular PSU', 89.99, 10, 45, 6, 'EVGA', 'SuperNOVA 650 G7',
 '{"wattage":650,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"Standard"}', true),

-- SFX-L
('Cooler Master V850 SFX Gold', '850W 80+ Gold SFX PSU for ITX builds', 149.99, 5, 18, 6, 'Cooler Master', 'V850 SFX',
 '{"wattage":850,"efficiency":"80+ Gold","modular":"Fully Modular","fan_size":"92mm","form_factor":"SFX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"ATX 3.0 / 12VHPWR"}', true),

-- Out of stock
('Corsair HX1500i', '1500W 80+ Platinum extreme PSU — limited edition', 449.99, 0, 0, 6, 'Corsair', 'HX1500i',
 '{"wattage":1500,"efficiency":"80+ Platinum","modular":"Fully Modular","fan_size":"140mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"ATX 3.0 / 12VHPWR"}', true),

('EVGA SuperNOVA 1000 T2', '1000W 80+ Titanium — discontinued EVGA model', 299.99, 0, 0, 6, 'EVGA', 'SuperNOVA 1000 T2',
 '{"wattage":1000,"efficiency":"80+ Titanium","modular":"Fully Modular","fan_size":"135mm","form_factor":"ATX","protections":"OVP/UVP/SCP/OCP/OTP","warranty_years":10,"cable_type":"Standard"}', false),

-- =============================================================================
-- CATEGORY 7: CASES (16 products)
-- Specs: form_factor, color, material, max_gpu_length, max_cpu_cooler_height, drive_bays_35, drive_bays_25, fans_included, tempered_glass, usb_front
-- =============================================================================

('Lian Li O11 Dynamic EVO', 'Versatile mid-tower with multi-layout support', 169.99, 8, 30, 7, 'Lian Li', 'O11 Dynamic EVO',
 '{"form_factor":"Mid Tower","color":"White","material":"Aluminum/Steel/Glass","max_gpu_length":"422mm","max_cpu_cooler_height":"167mm","drive_bays_35":3,"drive_bays_25":4,"fans_included":0,"tempered_glass":true,"usb_front":"2x USB-C, 2x USB-A"}', true),

('Lian Li O11D Mini', 'Compact dual-chamber case supporting ATX PSU', 129.99, 10, 25, 7, 'Lian Li', 'O11D Mini',
 '{"form_factor":"Mini Tower","color":"Black","material":"Aluminum/Steel/Glass","max_gpu_length":"395mm","max_cpu_cooler_height":"170mm","drive_bays_35":2,"drive_bays_25":2,"fans_included":0,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('NZXT H7 Flow', 'High-airflow mid-tower with perforated front panel', 129.99, 5, 40, 7, 'NZXT', 'H7 Flow',
 '{"form_factor":"Mid Tower","color":"White","material":"Steel/Glass","max_gpu_length":"400mm","max_cpu_cooler_height":"185mm","drive_bays_35":2,"drive_bays_25":2,"fans_included":2,"tempered_glass":true,"usb_front":"1x USB-C, 1x USB-A"}', true),

('NZXT H5 Flow', 'Compact mid-tower with excellent cable management', 94.99, 0, 50, 7, 'NZXT', 'H5 Flow',
 '{"form_factor":"Mid Tower","color":"Black","material":"Steel/Glass","max_gpu_length":"365mm","max_cpu_cooler_height":"165mm","drive_bays_35":1,"drive_bays_25":2,"fans_included":2,"tempered_glass":true,"usb_front":"1x USB-C, 1x USB-A"}', true),

('Fractal Design North', 'Elegant mid-tower with walnut front panel', 139.99, 5, 28, 7, 'Fractal Design', 'North',
 '{"form_factor":"Mid Tower","color":"Charcoal Black","material":"Steel/Wood/Mesh","max_gpu_length":"355mm","max_cpu_cooler_height":"170mm","drive_bays_35":2,"drive_bays_25":2,"fans_included":2,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('Fractal Design Torrent', 'Open-front high-airflow performance case', 189.99, 10, 20, 7, 'Fractal Design', 'Torrent',
 '{"form_factor":"Mid Tower","color":"Black","material":"Steel/Glass","max_gpu_length":"461mm","max_cpu_cooler_height":"188mm","drive_bays_35":4,"drive_bays_25":3,"fans_included":5,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('Fractal Design Meshify 2 Compact', 'Compact airflow-focused case with mesh front', 119.99, 12, 35, 7, 'Fractal Design', 'Meshify 2 Compact',
 '{"form_factor":"Mid Tower","color":"Black","material":"Steel/Mesh/Glass","max_gpu_length":"360mm","max_cpu_cooler_height":"169mm","drive_bays_35":2,"drive_bays_25":4,"fans_included":2,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('Corsair 5000D Airflow', 'High-airflow mid-tower with RapidRoute cable management', 164.99, 8, 22, 7, 'Corsair', '5000D Airflow',
 '{"form_factor":"Mid Tower","color":"White","material":"Steel/Glass","max_gpu_length":"420mm","max_cpu_cooler_height":"170mm","drive_bays_35":2,"drive_bays_25":4,"fans_included":2,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('Corsair 4000D Airflow', 'Popular mid-tower with clean design', 104.99, 10, 55, 7, 'Corsair', '4000D Airflow',
 '{"form_factor":"Mid Tower","color":"Black","material":"Steel/Glass","max_gpu_length":"360mm","max_cpu_cooler_height":"170mm","drive_bays_35":2,"drive_bays_25":2,"fans_included":2,"tempered_glass":true,"usb_front":"1x USB-C, 1x USB-A"}', true),

('Phanteks Eclipse G360A', 'Budget airflow case with RGB fans included', 89.99, 5, 60, 7, 'Phanteks', 'Eclipse G360A',
 '{"form_factor":"Mid Tower","color":"Black","material":"Steel/Mesh/Glass","max_gpu_length":"400mm","max_cpu_cooler_height":"163mm","drive_bays_35":2,"drive_bays_25":3,"fans_included":3,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('be quiet! Dark Base Pro 901', 'Premium full tower with sound dampening', 279.99, 0, 10, 7, 'be quiet!', 'Dark Base Pro 901',
 '{"form_factor":"Full Tower","color":"Black","material":"Steel/Glass","max_gpu_length":"495mm","max_cpu_cooler_height":"190mm","drive_bays_35":7,"drive_bays_25":5,"fans_included":3,"tempered_glass":true,"usb_front":"1x USB-C, 4x USB-A"}', true),

('Cooler Master NR200P Max', 'Premium Mini-ITX case with pre-installed PSU and AIO', 349.99, 5, 12, 7, 'Cooler Master', 'NR200P Max',
 '{"form_factor":"Mini-ITX","color":"Black","material":"Steel/Glass","max_gpu_length":"336mm","max_cpu_cooler_height":"155mm","drive_bays_35":0,"drive_bays_25":3,"fans_included":2,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('Cooler Master HAF 700', 'Extreme full tower for custom loops and E-ATX', 449.99, 0, 5, 7, 'Cooler Master', 'HAF 700',
 '{"form_factor":"Full Tower","color":"Black","material":"Steel/Mesh","max_gpu_length":"490mm","max_cpu_cooler_height":"191mm","drive_bays_35":6,"drive_bays_25":4,"fans_included":5,"tempered_glass":false,"usb_front":"1x USB-C, 4x USB-A"}', true),

('SSUPD Meshroom S', 'Ultra-compact small form factor case', 129.99, 0, 18, 7, 'SSUPD', 'Meshroom S',
 '{"form_factor":"Mini-ITX","color":"White","material":"Aluminum/Mesh","max_gpu_length":"340mm","max_cpu_cooler_height":"73mm","drive_bays_35":0,"drive_bays_25":1,"fans_included":0,"tempered_glass":false,"usb_front":"1x USB-C, 1x USB-A"}', true),

-- Out of stock
('Lian Li Lancool III RGB', 'Spacious mid-tower with RGB fans — very popular', 159.99, 0, 0, 7, 'Lian Li', 'Lancool III RGB',
 '{"form_factor":"Mid Tower","color":"Black","material":"Steel/Mesh/Glass","max_gpu_length":"435mm","max_cpu_cooler_height":"187mm","drive_bays_35":4,"drive_bays_25":4,"fans_included":4,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', true),

('NZXT H9 Elite', 'Dual-glass premium showcase case — discontinued color', 249.99, 20, 0, 7, 'NZXT', 'H9 Elite',
 '{"form_factor":"Mid Tower","color":"Matte White","material":"Steel/Glass","max_gpu_length":"435mm","max_cpu_cooler_height":"170mm","drive_bays_35":2,"drive_bays_25":2,"fans_included":4,"tempered_glass":true,"usb_front":"1x USB-C, 2x USB-A"}', false),

-- =============================================================================
-- CATEGORY 8: COOLING (16 products)
-- Specs: type, radiator_size, fan_count, fan_size, noise_level_dba, tdp_rating, rgb, socket_compatibility
-- =============================================================================

('Noctua NH-D15 G2', 'Next-gen dual-tower air cooler — best-in-class air cooling', 109.99, 0, 35, 8, 'Noctua', 'NH-D15 G2',
 '{"type":"Air","radiator_size":"N/A","fan_count":2,"fan_size":"140mm","noise_level_dba":24.6,"tdp_rating":250,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700, LGA 1200"}', true),

('Noctua NH-U12S chromax.black', 'Single-tower slim air cooler — RAM compatible', 79.99, 5, 50, 8, 'Noctua', 'NH-U12S',
 '{"type":"Air","radiator_size":"N/A","fan_count":1,"fan_size":"120mm","noise_level_dba":22.4,"tdp_rating":180,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700, LGA 1200"}', true),

('Noctua NH-L9i-17xx', 'Ultra-low-profile cooler for ITX builds', 49.99, 0, 40, 8, 'Noctua', 'NH-L9i-17xx',
 '{"type":"Air","radiator_size":"N/A","fan_count":1,"fan_size":"92mm","noise_level_dba":23.6,"tdp_rating":65,"rgb":false,"socket_compatibility":"LGA 1851, LGA 1700"}', true),

('Arctic Liquid Freezer III 360', '360mm AIO with offset contact frame — top value', 99.99, 8, 30, 8, 'Arctic', 'Liquid Freezer III 360',
 '{"type":"AIO Liquid","radiator_size":"360mm","fan_count":3,"fan_size":"120mm","noise_level_dba":22.2,"tdp_rating":350,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('Arctic Liquid Freezer III 280', '280mm AIO for near-flagship cooling at low noise', 84.99, 5, 35, 8, 'Arctic', 'Liquid Freezer III 280',
 '{"type":"AIO Liquid","radiator_size":"280mm","fan_count":2,"fan_size":"140mm","noise_level_dba":21.5,"tdp_rating":300,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('Arctic Liquid Freezer III 240', '240mm AIO — compact and efficient', 69.99, 10, 45, 8, 'Arctic', 'Liquid Freezer III 240',
 '{"type":"AIO Liquid","radiator_size":"240mm","fan_count":2,"fan_size":"120mm","noise_level_dba":22.5,"tdp_rating":250,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('Corsair iCUE H150i Elite LCD XT', '360mm AIO with LCD display on pump head', 279.99, 5, 15, 8, 'Corsair', 'H150i Elite LCD XT',
 '{"type":"AIO Liquid","radiator_size":"360mm","fan_count":3,"fan_size":"120mm","noise_level_dba":25,"tdp_rating":350,"rgb":true,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('Corsair iCUE H100i Elite', '240mm AIO with RGB fans', 149.99, 12, 28, 8, 'Corsair', 'H100i Elite',
 '{"type":"AIO Liquid","radiator_size":"240mm","fan_count":2,"fan_size":"120mm","noise_level_dba":26,"tdp_rating":250,"rgb":true,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('NZXT Kraken Elite 360', '360mm AIO with 2.36-inch LCD screen on pump head', 299.99, 0, 12, 8, 'NZXT', 'Kraken Elite 360',
 '{"type":"AIO Liquid","radiator_size":"360mm","fan_count":3,"fan_size":"120mm","noise_level_dba":25.2,"tdp_rating":350,"rgb":true,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('NZXT Kraken 240', '240mm AIO with customizable screen', 179.99, 10, 22, 8, 'NZXT', 'Kraken 240',
 '{"type":"AIO Liquid","radiator_size":"240mm","fan_count":2,"fan_size":"120mm","noise_level_dba":24.8,"tdp_rating":250,"rgb":true,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('be quiet! Dark Rock Pro 5', 'Premium dual-tower air cooler with Silent Wings', 89.99, 5, 30, 8, 'be quiet!', 'Dark Rock Pro 5',
 '{"type":"Air","radiator_size":"N/A","fan_count":2,"fan_size":"120mm/135mm","noise_level_dba":24.3,"tdp_rating":270,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('be quiet! Dark Rock 4', 'Single-tower silent air cooler', 69.99, 8, 40, 8, 'be quiet!', 'Dark Rock 4',
 '{"type":"Air","radiator_size":"N/A","fan_count":1,"fan_size":"135mm","noise_level_dba":21.4,"tdp_rating":200,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('Cooler Master Hyper 212 Halo', 'Budget air cooler with RGB halo ring', 39.99, 10, 70, 8, 'Cooler Master', 'Hyper 212 Halo',
 '{"type":"Air","radiator_size":"N/A","fan_count":1,"fan_size":"120mm","noise_level_dba":27,"tdp_rating":150,"rgb":true,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700, LGA 1200"}', true),

('Deepcool AK620 Digital', 'Dual-tower air cooler with top digital display', 69.99, 5, 35, 8, 'Deepcool', 'AK620 Digital',
 '{"type":"Air","radiator_size":"N/A","fan_count":2,"fan_size":"120mm","noise_level_dba":28,"tdp_rating":260,"rgb":false,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

-- Out of stock
('Corsair iCUE H170i Elite LCD', '420mm AIO — maximum radiator size', 329.99, 0, 0, 8, 'Corsair', 'H170i Elite LCD',
 '{"type":"AIO Liquid","radiator_size":"420mm","fan_count":3,"fan_size":"140mm","noise_level_dba":24,"tdp_rating":400,"rgb":true,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

('EK-AIO Elite 360 D-RGB', '360mm premium AIO — limited stock', 199.99, 15, 0, 8, 'EKWB', 'EK-AIO Elite 360',
 '{"type":"AIO Liquid","radiator_size":"360mm","fan_count":3,"fan_size":"120mm","noise_level_dba":25,"tdp_rating":350,"rgb":true,"socket_compatibility":"AM5, AM4, LGA 1851, LGA 1700"}', true),

-- =============================================================================
-- CATEGORY 9: PERIPHERALS (18 products)
-- Specs: type, connectivity, switch_type/sensor, dpi/polling_rate, weight, battery_life, rgb, extra features
-- =============================================================================

-- Keyboards
('Razer Huntsman V3 Pro', 'Full-size analog optical keyboard with adjustable actuation', 249.99, 5, 20, 9, 'Razer', 'Huntsman V3 Pro',
 '{"type":"Keyboard","connectivity":"Wired USB","switch_type":"Razer Analog Optical","layout":"Full-size","polling_rate":"8000 Hz","weight":"1081g","battery_life":"N/A","rgb":true,"hot_swappable":false}', true),

('Razer BlackWidow V4 75%', '75% wireless mechanical keyboard with knob', 189.99, 8, 30, 9, 'Razer', 'BlackWidow V4 75%',
 '{"type":"Keyboard","connectivity":"Wireless 2.4GHz / Bluetooth / USB","switch_type":"Razer Orange Tactile","layout":"75%","polling_rate":"1000 Hz","weight":"748g","battery_life":"200 hours","rgb":true,"hot_swappable":true}', true),

('Logitech G Pro X TKL', 'TKL wireless esports keyboard with Hall Effect analog switches', 229.99, 0, 25, 9, 'Logitech', 'G Pro X TKL',
 '{"type":"Keyboard","connectivity":"Wireless LIGHTSPEED / Bluetooth / USB","switch_type":"GX Optical Analog","layout":"TKL","polling_rate":"4000 Hz","weight":"660g","battery_life":"300 hours","rgb":true,"hot_swappable":true}', true),

('Corsair K70 Max', 'Full-size magnetic analog Hall Effect keyboard', 199.99, 10, 22, 9, 'Corsair', 'K70 Max',
 '{"type":"Keyboard","connectivity":"Wired USB","switch_type":"Corsair MGX Magnetic","layout":"Full-size","polling_rate":"8000 Hz","weight":"1200g","battery_life":"N/A","rgb":true,"hot_swappable":false}', true),

('Wooting 80HE', 'Hall Effect competitive gaming keyboard — best rapid trigger', 174.99, 0, 15, 9, 'Wooting', '80HE',
 '{"type":"Keyboard","connectivity":"Wired USB","switch_type":"Lekker L60 Hall Effect","layout":"TKL","polling_rate":"8000 Hz","weight":"780g","battery_life":"N/A","rgb":true,"hot_swappable":true}', true),

('Keychron Q1 Max', 'Premium 75% gasket-mount wireless mechanical keyboard', 219.99, 5, 18, 9, 'Keychron', 'Q1 Max',
 '{"type":"Keyboard","connectivity":"Wireless 2.4GHz / Bluetooth / USB","switch_type":"Gateron Jupiter Brown","layout":"75%","polling_rate":"1000 Hz","weight":"1740g","battery_life":"100 hours","rgb":true,"hot_swappable":true}', true),

-- Mice
('Logitech G Pro X Superlight 2', 'Ultra-lightweight wireless gaming mouse — esports standard', 159.99, 5, 35, 9, 'Logitech', 'G Pro X Superlight 2',
 '{"type":"Mouse","connectivity":"Wireless LIGHTSPEED / USB","sensor":"HERO 2","dpi":32000,"polling_rate":"4000 Hz","weight":"60g","battery_life":"95 hours","rgb":false,"buttons":5}', true),

('Razer DeathAdder V3 Pro', 'Ergonomic wireless gaming mouse — 63 grams', 149.99, 10, 30, 9, 'Razer', 'DeathAdder V3 Pro',
 '{"type":"Mouse","connectivity":"Wireless HyperSpeed / USB","sensor":"Focus Pro 36K","dpi":36000,"polling_rate":"4000 Hz","weight":"63g","battery_life":"90 hours","rgb":false,"buttons":5}', true),

('Razer Viper V3 Pro', 'Symmetrical ultra-lightweight wireless mouse', 159.99, 0, 20, 9, 'Razer', 'Viper V3 Pro',
 '{"type":"Mouse","connectivity":"Wireless HyperSpeed / USB","sensor":"Focus Pro 36K","dpi":36000,"polling_rate":"8000 Hz","weight":"54g","battery_life":"95 hours","rgb":false,"buttons":5}', true),

('Corsair M75 Wireless', 'Lightweight wireless gaming mouse with optical sensor', 129.99, 8, 40, 9, 'Corsair', 'M75 Wireless',
 '{"type":"Mouse","connectivity":"Wireless SLIPSTREAM / Bluetooth / USB","sensor":"Corsair Marksman","dpi":26000,"polling_rate":"2000 Hz","weight":"89g","battery_life":"100 hours","rgb":true,"buttons":6}', true),

('Pulsar X2V2 Mini', 'Compact symmetrical wireless mouse for claw grip', 99.99, 0, 28, 9, 'Pulsar', 'X2V2 Mini',
 '{"type":"Mouse","connectivity":"Wireless 2.4GHz / USB","sensor":"PAW3950","dpi":32000,"polling_rate":"4000 Hz","weight":"52g","battery_life":"120 hours","rgb":false,"buttons":5}', true),

('SteelSeries Aerox 5 Wireless', 'Ultralight wireless mouse with extra buttons', 109.99, 15, 35, 9, 'SteelSeries', 'Aerox 5 Wireless',
 '{"type":"Mouse","connectivity":"Wireless Quantum 2.0 / Bluetooth / USB","sensor":"TrueMove Air","dpi":18000,"polling_rate":"1000 Hz","weight":"74g","battery_life":"180 hours","rgb":true,"buttons":9}', true),

-- Headsets
('SteelSeries Arctis Nova Pro Wireless', 'Premium multi-platform wireless gaming headset with ANC', 349.99, 5, 15, 9, 'SteelSeries', 'Arctis Nova Pro Wireless',
 '{"type":"Headset","connectivity":"Wireless 2.4GHz / Bluetooth","driver_size":"40mm","frequency_response":"10-40000 Hz","weight":"338g","battery_life":"38 hours","rgb":false,"anc":true,"microphone":"Retractable ClearCast Gen 2"}', true),

('Logitech G Pro X 2 Lightspeed', 'Wireless esports headset with graphene drivers', 249.99, 8, 22, 9, 'Logitech', 'G Pro X 2',
 '{"type":"Headset","connectivity":"Wireless LIGHTSPEED / Bluetooth / 3.5mm","driver_size":"50mm","frequency_response":"20-20000 Hz","weight":"345g","battery_life":"50 hours","rgb":false,"anc":false,"microphone":"Detachable Boom"}', true),

('HyperX Cloud III Wireless', 'Comfortable wireless gaming headset with DTS:X spatial audio', 149.99, 12, 40, 9, 'HyperX', 'Cloud III Wireless',
 '{"type":"Headset","connectivity":"Wireless 2.4GHz / USB","driver_size":"53mm","frequency_response":"10-21000 Hz","weight":"330g","battery_life":"120 hours","rgb":false,"anc":false,"microphone":"Detachable Boom"}', true),

('Razer BlackShark V2 Pro', 'Wireless esports headset with THX Spatial Audio', 179.99, 10, 25, 9, 'Razer', 'BlackShark V2 Pro',
 '{"type":"Headset","connectivity":"Wireless HyperSpeed / Bluetooth / 3.5mm","driver_size":"50mm","frequency_response":"12-28000 Hz","weight":"320g","battery_life":"70 hours","rgb":false,"anc":true,"microphone":"Detachable HyperClear Super Wideband"}', true),

-- Budget peripheral
('Redragon K552 Kumara', 'Budget TKL mechanical keyboard for beginners', 34.99, 0, 100, 9, 'Redragon', 'K552 Kumara',
 '{"type":"Keyboard","connectivity":"Wired USB","switch_type":"Outemu Red","layout":"TKL","polling_rate":"1000 Hz","weight":"680g","battery_life":"N/A","rgb":true,"hot_swappable":false}', true),

-- Out of stock
('Finalmouse UltralightX', 'Ultra-lightweight wireless gaming mouse — limited drop', 189.99, 0, 0, 9, 'Finalmouse', 'UltralightX',
 '{"type":"Mouse","connectivity":"Wireless 2.4GHz / USB","sensor":"Custom","dpi":26000,"polling_rate":"8000 Hz","weight":"40g","battery_life":"150 hours","rgb":false,"buttons":5}', true),

-- =============================================================================
-- CATEGORY 10: MONITORS (18 products)
-- Specs: size, resolution, refresh_rate, panel_type, response_time, hdr, adaptive_sync, curved, ports, vesa_mount
-- =============================================================================

('LG 27GP850-B UltraGear', '27" 1440p 165Hz Nano IPS gaming monitor', 349.99, 10, 25, 10, 'LG', '27GP850-B',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"165 Hz","panel_type":"Nano IPS","response_time":"1ms","hdr":"HDR 400","adaptive_sync":"G-Sync Compatible / FreeSync Premium","curved":false,"ports":"2x HDMI 2.0, 1x DP 1.4, USB Hub","vesa_mount":true}', true),

('LG 27GR95QE-B UltraGear OLED', '27" 1440p 240Hz OLED — stunning contrast and speed', 799.99, 5, 12, 10, 'LG', '27GR95QE-B',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"240 Hz","panel_type":"WOLED","response_time":"0.03ms","hdr":"HDR True Black 400","adaptive_sync":"G-Sync Compatible / FreeSync Premium Pro","curved":false,"ports":"2x HDMI 2.1, 1x DP 1.4, USB-C","vesa_mount":true}', true),

('LG 32GS95UE UltraGear OLED', '32" 4K 240Hz OLED — flagship gaming monitor', 1299.99, 0, 8, 10, 'LG', '32GS95UE',
 '{"size":"32 inch","resolution":"3840x2160","refresh_rate":"240 Hz","panel_type":"WOLED","response_time":"0.03ms","hdr":"HDR True Black 400","adaptive_sync":"G-Sync Compatible / FreeSync Premium Pro","curved":false,"ports":"2x HDMI 2.1, 1x DP 1.4, USB-C 90W","vesa_mount":true}', true),

('Samsung Odyssey OLED G8 34"', '34" ultrawide 1440p 175Hz QD-OLED curved monitor', 1099.99, 8, 10, 10, 'Samsung', 'Odyssey OLED G8',
 '{"size":"34 inch","resolution":"3440x1440","refresh_rate":"175 Hz","panel_type":"QD-OLED","response_time":"0.03ms","hdr":"HDR True Black 400","adaptive_sync":"G-Sync Compatible / FreeSync Premium Pro","curved":true,"ports":"1x HDMI 2.1, 1x DP 1.4, 1x Mini DP, USB-C 65W","vesa_mount":true}', true),

('Samsung Odyssey G7 32"', '32" 1440p 240Hz VA curved gaming monitor', 499.99, 15, 20, 10, 'Samsung', 'Odyssey G7',
 '{"size":"32 inch","resolution":"2560x1440","refresh_rate":"240 Hz","panel_type":"VA","response_time":"1ms","hdr":"HDR 600","adaptive_sync":"G-Sync Compatible / FreeSync Premium Pro","curved":true,"ports":"2x HDMI 2.0, 1x DP 1.4","vesa_mount":true}', true),

('Samsung Odyssey G5 27"', '27" 1440p 165Hz VA curved monitor — great value', 249.99, 10, 40, 10, 'Samsung', 'Odyssey G5',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"165 Hz","panel_type":"VA","response_time":"1ms","hdr":"HDR 10","adaptive_sync":"FreeSync Premium","curved":true,"ports":"1x HDMI 2.0, 1x DP 1.2","vesa_mount":true}', true),

('ASUS ROG Swift PG27AQN', '27" 1440p 360Hz IPS — fastest esports monitor', 899.99, 0, 10, 10, 'ASUS', 'ROG Swift PG27AQN',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"360 Hz","panel_type":"IPS","response_time":"1ms","hdr":"HDR 600","adaptive_sync":"G-Sync / FreeSync","curved":false,"ports":"2x HDMI 2.0, 1x DP 1.4, USB Hub","vesa_mount":true}', true),

('ASUS ROG Swift OLED PG49WCD', '49" super ultrawide dual 1440p 144Hz QD-OLED gaming monitor', 1499.99, 0, 5, 10, 'ASUS', 'ROG Swift PG49WCD',
 '{"size":"49 inch","resolution":"5120x1440","refresh_rate":"144 Hz","panel_type":"QD-OLED","response_time":"0.03ms","hdr":"HDR True Black 400","adaptive_sync":"G-Sync Compatible / FreeSync Premium Pro","curved":true,"ports":"2x HDMI 2.1, 1x DP 1.4, USB-C 90W","vesa_mount":true}', true),

('ASUS ProArt PA278QV', '27" 1440p IPS professional monitor for content creators', 319.99, 5, 30, 10, 'ASUS', 'ProArt PA278QV',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"75 Hz","panel_type":"IPS","response_time":"5ms","hdr":"No","adaptive_sync":"Adaptive Sync","curved":false,"ports":"1x HDMI, 1x DP, 1x DVI, USB Hub","vesa_mount":true}', true),

('Dell S2722DGM', '27" 1440p 165Hz VA curved monitor — budget curved', 249.99, 12, 35, 10, 'Dell', 'S2722DGM',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"165 Hz","panel_type":"VA","response_time":"1ms","hdr":"No","adaptive_sync":"FreeSync Premium","curved":true,"ports":"2x HDMI 2.0, 1x DP 1.2","vesa_mount":true}', true),

('Dell U2723QE UltraSharp', '27" 4K IPS USB-C professional monitor', 519.99, 8, 18, 10, 'Dell', 'U2723QE',
 '{"size":"27 inch","resolution":"3840x2160","refresh_rate":"60 Hz","panel_type":"IPS Black","response_time":"5ms","hdr":"HDR 400","adaptive_sync":"No","curved":false,"ports":"1x HDMI, 1x DP, USB-C 90W, USB Hub, RJ45","vesa_mount":true}', true),

('BenQ Mobiuz EX2710Q', '27" 1440p 165Hz IPS gaming monitor with speakers', 349.99, 10, 28, 10, 'BenQ', 'Mobiuz EX2710Q',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"165 Hz","panel_type":"IPS","response_time":"1ms","hdr":"HDR 400","adaptive_sync":"FreeSync Premium","curved":false,"ports":"2x HDMI 2.0, 1x DP 1.4, USB-C","vesa_mount":true}', true),

('BenQ Zowie XL2546X', '24.5" 1080p 240Hz DyAc2 esports monitor — pro tournament standard', 549.99, 0, 15, 10, 'BenQ', 'Zowie XL2546X',
 '{"size":"24.5 inch","resolution":"1920x1080","refresh_rate":"240 Hz","panel_type":"TN","response_time":"0.5ms","hdr":"No","adaptive_sync":"FreeSync","curved":false,"ports":"3x HDMI 2.0, 1x DP 1.4, USB Hub","vesa_mount":true}', true),

('Acer Predator X27U', '27" 1440p 240Hz OLED gaming monitor', 799.99, 5, 14, 10, 'Acer', 'Predator X27U',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"240 Hz","panel_type":"OLED","response_time":"0.01ms","hdr":"HDR True Black 400","adaptive_sync":"G-Sync Compatible / FreeSync Premium","curved":false,"ports":"2x HDMI 2.1, 1x DP 1.4, USB-C","vesa_mount":true}', true),

('Acer Nitro XV272U V', '27" 1440p 170Hz IPS budget gaming monitor', 219.99, 8, 45, 10, 'Acer', 'Nitro XV272U',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"170 Hz","panel_type":"IPS","response_time":"1ms","hdr":"No","adaptive_sync":"FreeSync Premium","curved":false,"ports":"2x HDMI 2.0, 1x DP 1.2","vesa_mount":true}', true),

('Gigabyte M27Q X', '27" 1440p 240Hz IPS KVM monitor', 379.99, 10, 20, 10, 'Gigabyte', 'M27Q X',
 '{"size":"27 inch","resolution":"2560x1440","refresh_rate":"240 Hz","panel_type":"IPS","response_time":"1ms","hdr":"HDR 400","adaptive_sync":"FreeSync Premium","curved":false,"ports":"2x HDMI 2.1, 1x DP 1.4, USB-C KVM","vesa_mount":true}', true),

-- Out of stock
('LG 48GQ900-B UltraGear', '48" 4K 138Hz OLED — massive gaming TV monitor', 1199.99, 0, 0, 10, 'LG', '48GQ900-B',
 '{"size":"48 inch","resolution":"3840x2160","refresh_rate":"138 Hz","panel_type":"WOLED","response_time":"0.1ms","hdr":"HDR True Black 400","adaptive_sync":"G-Sync Compatible / FreeSync Premium","curved":false,"ports":"3x HDMI 2.1, 1x DP 1.4, USB-C","vesa_mount":true}', true),

('ASUS ROG Swift PG32UQ', '32" 4K 144Hz IPS — previous gen flagshop now sold out', 799.99, 20, 0, 10, 'ASUS', 'ROG Swift PG32UQ',
 '{"size":"32 inch","resolution":"3840x2160","refresh_rate":"144 Hz","panel_type":"IPS","response_time":"1ms","hdr":"HDR 600","adaptive_sync":"G-Sync Compatible / FreeSync Premium Pro","curved":false,"ports":"2x HDMI 2.1, 1x DP 1.4, USB Hub","vesa_mount":true}', false);


-- =============================================================================
-- SEED SOME REVIEWS for rating filter testing
-- These require existing user IDs. We'll create a dummy user if needed.
-- =============================================================================

-- Create a test user for reviews if none exist
INSERT INTO users (first_name, last_name, email, password_hash, role_id)
SELECT 'Review', 'Bot', 'reviewbot@obsolyx.com', '$2b$10$dummyhashnotarealpasswordhash000000000000000000', 1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'reviewbot@obsolyx.com');

-- Insert reviews with varied ratings (products 1-30 get reviews, rest don't — tests null rating filtering)
DO $$
DECLARE
  bot_id INTEGER;
  ratings INTEGER[] := ARRAY[5,4,5,3,4,5,4,3,2,5, 4,3,5,4,4,3,5,1,4,5, 5,4,3,4,5,4,3,5,4,2];
  i INTEGER;
BEGIN
  SELECT user_id INTO bot_id FROM users WHERE email = 'reviewbot@obsolyx.com';

  FOR i IN 1..30 LOOP
    INSERT INTO reviews (user_id, product_id, rating, comment)
    VALUES (bot_id, i, ratings[i],
      CASE WHEN ratings[i] >= 4 THEN 'Great product! Would buy again.'
           WHEN ratings[i] = 3 THEN 'Decent, meets expectations but nothing special.'
           WHEN ratings[i] = 2 THEN 'Below average, expected more for the price.'
           ELSE 'Disappointing, did not meet expectations.' END)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- Add a second reviewer for some products to create averaged ratings
INSERT INTO users (first_name, last_name, email, password_hash, role_id)
SELECT 'Test', 'Reviewer', 'tester@obsolyx.com', '$2b$10$dummyhashnotarealpasswordhash000000000000000000', 1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'tester@obsolyx.com');

DO $$
DECLARE
  tester_id INTEGER;
  ratings2 INTEGER[] := ARRAY[4,5,4,4,5,3,5,4,3,4, 5,4,4,5,3,4,4,2,5,4];
  i INTEGER;
BEGIN
  SELECT user_id INTO tester_id FROM users WHERE email = 'tester@obsolyx.com';

  FOR i IN 1..20 LOOP
    INSERT INTO reviews (user_id, product_id, rating, comment)
    VALUES (tester_id, i, ratings2[i],
      CASE WHEN ratings2[i] >= 4 THEN 'Solid product, would recommend to others.'
           WHEN ratings2[i] = 3 THEN 'Its okay, nothing special for this price range.'
           ELSE 'Not recommended, look for alternatives.' END)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- =============================================================================
-- VERIFY COUNTS
-- =============================================================================
DO $$
DECLARE
  total_products INTEGER;
  total_reviews INTEGER;
  cat_counts TEXT;
BEGIN
  SELECT COUNT(*) INTO total_products FROM products;
  SELECT COUNT(*) INTO total_reviews FROM reviews;

  SELECT string_agg(name || ': ' || cnt::text, ', ' ORDER BY name) INTO cat_counts
  FROM (
    SELECT c.name, COUNT(p.product_id) as cnt
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.category_id
    GROUP BY c.name
  ) sub;

  RAISE NOTICE '✅ Seeded % products and % reviews', total_products, total_reviews;
  RAISE NOTICE '📊 Per category: %', cat_counts;
END $$;
