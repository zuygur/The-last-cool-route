// glossary.js - 16 bilingual (EN/TR) Scientific Glossary terms with verified direct institutional sources

const GlossaryData = [
    {
        id: 'urban_heat_island',
        icon: '🌡️',
        relatedCards: ['urban_heat_island'],
        en: {
            term: 'Urban Heat Island',
            definition: 'The localized phenomenon where densely built cities record higher air and surface temperatures than surrounding rural, vegetated areas—especially at night.',
            simpleExplanation: 'Unlike global climate change (long-term planetary warming), the urban heat island is a local neighborhood effect: roads, dark roofs, and concrete walls soak up sunlight all day and release heat slowly after sunset. Climate-driven heatwaves then stack extra heat on top of these hot urban pockets.',
            urbanExample: 'A sunlit downtown parking lot surrounded by unshaded apartment blocks stays hot late into the evening, while a tree-filled city park a few blocks away cools down much faster.',
            gameRelevance: 'Driven by the 9-zone Urban Heat Risk score on the Climate Dashboard and Heat Map, and reflected in nighttime cooling relief (paved high-UHI cities cool far less at night than vegetated cities).',
            sources: [
                {
                    title: 'What Are Heat Islands?',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/what-are-heat-islands'
                }
            ]
        },
        tr: {
            term: 'Kentsel Isı Adası',
            definition: 'Yoğun yapılaşmış şehirlerin, çevrelerindeki kırsal ve bitki örtülü alanlara kıyasla—özellikle geceleri—daha yüksek hava ve yüzey sıcaklıklarına ulaşması şeklindeki yerel olgudur.',
            simpleExplanation: 'Küresel iklim değişikliğinden (gezegen ölçeğindeki uzun vadeli ısınmadan) farklı olarak kentsel ısı adası yerel bir şehir etkisidir: asfalt yollar, koyu çatılar ve beton duvarlar gün boyu güneş enerjisini emer ve gün batımından sonra ısıyı yavaşça salar. İklim kaynaklı sıcak hava dalgaları da bu yerel sıcak ceplerin üzerine eklenir.',
            urbanExample: 'Gölgesiz apartmanlarla çevrili güneş altındaki bir merkez otoparkı akşam geç saatlere kadar sıcak kalırken, birkaç sokak ötedeki ağaçlık bir şehir parkı çok daha hızlı serinler.',
            gameRelevance: 'İklim Paneli ve 9 bölgeli Isı Haritasındaki Kentsel Isı Riski göstergesiyle izlenir; ayrıca gece serinlemesini etkiler (beton yoğunluğu yüksek şehirler gece daha az soğur).',
            sources: [
                {
                    title: 'What Are Heat Islands?',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/what-are-heat-islands'
                }
            ]
        }
    },
    {
        id: 'evapotranspiration',
        icon: '🍃',
        relatedCards: ['urban_trees', 'green_roofs'],
        en: {
            term: 'Evapotranspiration',
            definition: 'The combined transfer of water vapor from Earth\'s surface to the atmosphere through direct evaporation from soil and wet surfaces plus transpiration through plant leaves.',
            simpleExplanation: 'Evaporation alone happens from any wet surface (like a puddle drying in the sun), whereas evapotranspiration combines that physical evaporation with biological transpiration—plants drawing water through roots and releasing vapor from leaf pores. Turning liquid water into vapor absorbs heat energy, helping cool air around leaves when moisture is available.',
            urbanExample: 'Healthy street trees and moist green roofs help cool summer street air slightly more than dry, paved surfaces, though the cooling strength varies with species, irrigation, and air humidity.',
            gameRelevance: 'Part of why mature 2026 shade trees and Green Roof Gardens reduce local neighborhood heat risk more effectively than dry inert surfaces, whereas Drought-Resistant Greens transpire less to save water.',
            sources: [
                {
                    title: 'Evapotranspiration and the Water Cycle',
                    org: 'U.S. Geological Survey (USGS) Water Science School',
                    url: 'https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle'
                },
                {
                    title: 'Using Trees and Vegetation to Reduce Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands'
                }
            ]
        },
        tr: {
            term: 'Evapotranspirasyon',
            definition: 'Toprak ve ıslak yüzeylerden doğrudan buharlaşma ile bitki yapraklarından gerçekleşen terlemenin (transpirasyon) birlikte suyu su buharı olarak atmosfere aktarma sürecidir.',
            simpleExplanation: 'Tek başına buharlaşma güneş altındaki herhangi bir su birikintisinden gerçekleşebilir; evapotranspirasyon ise bu fiziksel buharlaşmayı bitkilerin kökleriyle su alıp yaprak gözeneklerinden buhar saldığı biyolojik terlemeyle birleştirir. Sıvı su buhara dönüşürken çevreden ısı enerjisi çeker ve yeterli nem olduğunda yaprak çevresini serinletmeye yardımcı olur.',
            urbanExample: 'Sağlıklı sokak ağaçları ve nemli yeşil çatılar yazın sokak havasını kuru, asfalt kaplı yüzeylere göre bir miktar daha serinletebilir; ancak serinletme gücü bitki türüne, sulamaya ve havanın nemine göre değişir.',
            gameRelevance: '2026\'daki yetişkin gölge ağaçlarının ve Yeşil Çatı Bahçelerinin yerel mahalle ısı riskini kuru yüzeylerden daha güçlü azaltmasının nedenlerinden biridir; Kuraklığa Dayanıklı Yeşil ise su korumak için daha az terler.',
            sources: [
                {
                    title: 'Evapotranspiration and the Water Cycle',
                    org: 'ABD Jeoloji Araştırmaları Kurumu (USGS) Water Science School',
                    url: 'https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle'
                },
                {
                    title: 'Using Trees and Vegetation to Reduce Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands'
                }
            ]
        }
    },
    {
        id: 'permeable_pavement',
        icon: '🧱',
        relatedCards: ['permeable_pavement'],
        en: {
            term: 'Permeable Pavement',
            definition: 'A porous paving surface—such as pervious concrete, porous asphalt, or interlocking pavers over a stone bed—that lets rainwater drain through into underlying soil or storage.',
            simpleExplanation: 'Instead of acting like a sealed surface that sends rain rushing into storm drains, permeable pavement lets rain and snowmelt infiltrate through the surface into underlying gravel and soil. While those layers can trap sediment and some pollutants, water-quality performance depends on design, subbase materials, local soil conditions, and regular maintenance—and it does not produce drinking water.',
            urbanExample: 'Replacing sealed asphalt along commercial side streets and parking bays with permeable pavers reduces street puddles and downstream flash-flooding, provided pores are periodically cleaned.',
            gameRelevance: 'Built on non-intersection road lanes as Permeable Pavement (5 EC in 2016), adding +12 to the game\'s Water Security index via stormwater infiltration (distinct from drinking-water production), reducing Flash Flood risk, and aiding Hasan\'s flood mission.',
            sources: [
                {
                    title: 'Soak Up the Rain: Permeable Pavement',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-permeable-pavement'
                }
            ]
        },
        tr: {
            term: 'Geçirgen Zemin',
            definition: 'Altındaki kırma taş haznesinin üzerine yerleştirilen ve yağmur suyunun yüzeyden süzülerek toprağa veya depolama katmanına geçmesini sağlayan gözenekli yol kaplamasıdır.',
            simpleExplanation: 'Yağmuru doğrudan mazgallara akıtan geçirimsiz bir kaplama gibi davranmak yerine, geçirgen zemin yağmur ve kar suyunun yüzeydeki boşluklardan altındaki kırma taş haznesine ve toprağa sızmasını sağlar. Alt katmanlar bazı kirleticileri tutabilse de arıtma verimi tasarıma, dolgu malzemesine, toprak koşullarına ve düzenli bakıma bağlıdır—ve bu süreç içme suyu üretmez.',
            urbanExample: 'Ticari ara sokaklardaki ve park ceplerindeki kapalı asfaltı geçirgen parkelerle değiştirmek, gözenekler düzenli temizlendiği sürece sokak taşkınlarını ve su birikintilerini azaltır.',
            gameRelevance: 'Kavşak dışındaki yol şeritlerine Geçirgen Zemin (2016\'da 5 EC) olarak kurulur; yağmur suyu sızdırma yoluyla oyundaki Su Güvenliği endeksine (+12) katkı sağlar (doğrudan içme suyu üretimi değildir), Ani Sel riskini azaltır ve Hasan\'ın sel görevi için gereklidir.',
            sources: [
                {
                    title: 'Soak Up the Rain: Permeable Pavement',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-permeable-pavement'
                }
            ]
        }
    },
    {
        id: 'stormwater_runoff',
        icon: '🌧️',
        relatedCards: ['stormwater_vs_supply', 'permeable_pavement'],
        en: {
            term: 'Stormwater Runoff',
            definition: 'Rainwater or snowmelt that flows across rooftops, roads, and paved land surfaces instead of soaking into soil.',
            simpleExplanation: 'When heavy rain falls on impervious concrete and asphalt, water has nowhere to soak in—so it races downhill across streets, picking up litter, oil, and sediment before flooding low intersections. Unlike clean stored water supply, raw urban runoff is a flood and pollution hazard unless captured and treated appropriately.',
            urbanExample: 'During a sudden summer cloudburst in a tightly paved district, overloaded street drains back up within minutes, pushing muddy water onto ground-floor shops.',
            gameRelevance: 'Central to Hasan\'s neighborhood and the Day 1 Flash Flood event: Permeable Pavement, Green Roof Gardens, and Rainwater Collectors slow or capture runoff before damage occurs.',
            sources: [
                {
                    title: 'Green Infrastructure: Mitigate Flooding',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/green-infrastructure/mitigate-flooding'
                }
            ]
        },
        tr: {
            term: 'Yağmur Suyu Yüzey Akışı',
            definition: 'Toprağa sızmak yerine çatılar, yollar ve geçirimsiz kaplı yüzeyler üzerinden akarak ilerleyen yağmur veya kar erimesi suyudur.',
            simpleExplanation: 'Şiddetli yağmur geçirimsiz beton ve asfalta düştüğünde su toprağa inemez; bunun yerine sokaklardan hızla aşağı akar, çöp, yağ ve tortuları sürükleyerek alçak kavşaklarda taşkına yol açar. Temiz içme suyu kaynağından farklı olarak ham yüzey akışı, uygun biçimde tutulup arıtılmadıkça bir sel ve kirlilik riskidir.',
            urbanExample: 'Yoğun asfaltlı bir ilçede ani bir yaz sağanağı sırasında yağmur suyu kanalları dakikalar içinde dolar ve zemin kattaki dükkânlara çamurlu su taşabilir.',
            gameRelevance: 'Hasan\'ın mahallesi ve 1. Gün Ani Sel olayıyla doğrudan ilgilidir: Geçirgen Zemin, Yeşil Çatı Bahçesi ve Yağmur Suyu Toplayıcı hasar oluşmadan yüzey akışını yavaşlatır veya yakalar.',
            sources: [
                {
                    title: 'Green Infrastructure: Mitigate Flooding',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/green-infrastructure/mitigate-flooding'
                }
            ]
        }
    },
    {
        id: 'rainwater_harvesting',
        icon: '🪣',
        relatedCards: ['rainwater_harvesting'],
        en: {
            term: 'Rainwater Harvesting',
            definition: 'The collection, conveyance, and storage of rainwater runoff—commonly from building rooftops into rain barrels or cisterns—for later non-potable reuse.',
            simpleExplanation: 'Catching clean rain off roofs during storms and storing it in tanks gives neighborhoods free water to irrigate street trees and clean sidewalks later during dry weeks (while drinking use still requires treatment).',
            urbanExample: 'An apartment block routes roof downspouts into a covered basement cistern that waters courtyard gardens through hot, dry summer months.',
            gameRelevance: 'Represented by Rainwater Collector (5 EC in 2016), which boosts Water Security (+18) and supports both Water Crisis and Flash Flood readiness, plus Hasan\'s and Zeynep\'s missions.',
            sources: [
                {
                    title: 'What You Can Do to Soak Up the Rain',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/soakuptherain/what-you-can-do-soak-rain'
                }
            ]
        },
        tr: {
            term: 'Yağmur Suyu Hasadı',
            definition: 'Yağmur suyu akışının—çoğunlukla bina çatılarından varil veya sarnıçlara yönlendirilerek—sonraki içme dışı kullanımlar için toplanıp depolanmasıdır.',
            simpleExplanation: 'Yağışlı günlerde çatılardan gelen yağmuru depolarda biriktirmek, kurak haftalarda kent ağaçlarını sulamak ve temizlik için hazır su sağlar (içme suyu kullanımı için ayrıca arıtma gerekir).',
            urbanExample: 'Bir apartman bloğunda çatı oluklarının kapalı bir sarnıca bağlanmasıyla biriken su, sıcak ve kurak yaz aylarında bahçe sulamasında kullanılır.',
            gameRelevance: 'Oyunda Su Güvenliğini (+18) artıran, hem Su Krizi hem Ani Sel hazırlığını destekleyen ve Hasan ile Zeynep\'in görevlerinde yer alan Yağmur Suyu Toplayıcı (2016\'da 5 EC) ile temsil edilir.',
            sources: [
                {
                    title: 'What You Can Do to Soak Up the Rain',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/soakuptherain/what-you-can-do-soak-rain'
                }
            ]
        }
    },
    {
        id: 'green_roof',
        icon: '🌿',
        relatedCards: ['green_roofs'],
        en: {
            term: 'Green Roof',
            definition: 'A multi-layered rooftop system combining waterproofing, drainage, lightweight soil substrate, and living vegetation installed over a building roof.',
            simpleExplanation: 'Unlike a bare Cool Roof that relies on reflective coatings, a green roof turns a bare roof into a living garden—insulating the building below, cooling rooftop air via evapotranspiration, and holding rainwater in its soil (while requiring structural support and maintenance).',
            urbanExample: 'An extensive sedum-planted green roof on a municipal building lowers roof surface heat, trims summer cooling electricity demand, and absorbs a meaningful share of moderate rainstorms.',
            gameRelevance: 'Green Roof Gardens install on building rooftops to cool local blocks (-14), reduce citywide average air temperature (-0.45°C within the 8.0°C cap), retain stormwater (+5 Water Security), and satisfy Hasan\'s and Ayşe\'s missions.',
            sources: [
                {
                    title: 'Using Green Roofs to Reduce Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands'
                }
            ]
        },
        tr: {
            term: 'Yeşil Çatı',
            definition: 'Bir binanın çatısı üzerine su yalıtımı, drenaj, hafif yetiştirme toprağı ve canlı bitki örtüsü katmanlarının birlikte kurulduğu çatı sistemidir.',
            simpleExplanation: 'Yansıtıcı kaplamalara dayanan çıplak bir Serin Çatıdan farklı olarak yeşil çatı, çatıyı yaşayan bir bahçeye dönüştürür: alt katları yalıtır, evapotranspirasyonla çatı havasını serinletir ve toprağında yağmur suyunu tutar (ancak çatı taşıyıcı gücü ve düzenli bakım gerektirir).',
            urbanExample: 'Bir kamu binasındaki hafif sedum bitkili yeşil çatı, çatı yüzey sıcaklığını düşürür, yazın klima elektrik ihtiyacını azaltır ve orta şiddetli yağışların önemli bir kısmını emer.',
            gameRelevance: 'Yeşil Çatı Bahçeleri binalara kurularak yerel mahalle ısısını azaltır (-14), şehir ortalama sıcaklığını düşürür (8.0°C toplam serinleme sınırı içinde -0.45°C), yağmur suyu tutar (+5 Su Güvenliği) ve Hasan ile Ayşe\'nin görevlerini karşılar.',
            sources: [
                {
                    title: 'Using Green Roofs to Reduce Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands'
                }
            ]
        }
    },
    {
        id: 'cool_roof',
        icon: '🏠',
        relatedCards: [],
        en: {
            term: 'Cool Roof',
            definition: 'A roof engineered with high-solar-reflectance and high-thermal-emittance materials or coatings so it absorbs far less sunlight than a conventional dark roof.',
            simpleExplanation: 'Just like wearing a white shirt instead of a black shirt on a sunny day, a light or reflective cool roof reflects a larger share of incoming solar radiation (higher albedo) instead of turning it into trapped building heat, while high thermal emittance helps it shed heat it does absorb. Unlike a Green Roof, it uses reflective surfaces rather than plants and soil (it does not store stormwater, and in cold winters it can slightly increase heating demand if not balanced with insulation).',
            urbanExample: 'Applying a certified white reflective elastomer coating over an apartment block\'s dark tar roof keeps the roof surface dramatically cooler on July afternoons without adding soil weight or irrigation needs.',
            gameRelevance: 'Not a separate buildable item in this version of the game (where rooftops feature Green Roof Gardens, Rooftop Solar, Water-Saving Infrastructure, and Drought-Resistant Greens), though the same sunlight-reflection physics (albedo) underpins cool-material comparisons in Science Cards.',
            sources: [
                {
                    title: 'Using Cool Roofs to Reduce Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-cool-roofs-reduce-heat-islands'
                }
            ]
        },
        tr: {
            term: 'Serin Çatı',
            definition: 'Geleneksel koyu çatılara göre çok daha az güneş ışığı emmesi için yüksek güneş yansıtıcılığına ve yüksek ısıl yayıcılığa sahip malzeme veya kaplamalarla tasarlanan çatıdır.',
            simpleExplanation: 'Güneşli bir günde siyah yerine beyaz tişört giymek gibi, açık renkli veya yansıtıcı bir serin çatı gelen güneş ışınımının daha büyük bir kısmını geri yansıtarak (yüksek albedo) binada ısı birikmesini azaltır; yüksek ısıl yayıcılık da emilen ısının atılmasına yardımcı olur. Yeşil Çatıdan farklı olarak bitki ve toprak yerine yansıtıcı yüzey kullanır (yağmur suyu depolamaz ve soğuk kışlarda iyi yalıtımla dengelenmezse ısıtma ihtiyacını hafifçe artırabilir).',
            urbanExample: 'Bir apartmanın koyu ziftli çatısına yüksek yansıtıcı beyaz kaplama uygulanması, toprak ağırlığı veya sulama ihtiyacı eklemeden temmuz öğleden sonralarında çatı yüzeyini belirgin biçimde daha serin tutar.',
            gameRelevance: 'Oyunun bu sürümünde ayrı bir inşaat öğesi değildir (çatılarda Yeşil Çatı Bahçesi, Çatı Güneş Paneli, Su Tasarrufu Altyapısı ve Kuraklığa Dayanıklı Yeşil yer alır); ancak güneş yansıtma fiziği (albedo) Bilim Kartlarındaki karşılaştırmaların temelini oluşturur.',
            sources: [
                {
                    title: 'Using Cool Roofs to Reduce Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-cool-roofs-reduce-heat-islands'
                }
            ]
        }
    },
    {
        id: 'urban_canopy',
        icon: '🌳',
        relatedCards: ['urban_trees'],
        en: {
            term: 'Urban Canopy',
            definition: 'The collective overhead layer formed by tree crowns, branches, and leaves across a city. When measured as tree canopy cover, it describes the proportion or percentage of neighborhood land area covered by tree crowns when viewed from above.',
            simpleExplanation: 'Think of urban canopy as the city\'s overhead leafy layer—unlike ground shade, which moves across the street as sun angle changes through the day, canopy cover measures how much of a neighborhood is capped by tree crowns from an aerial view. One tiny sapling covers almost nothing, while connected mature trees create cooler walking corridors and slow rainfall.',
            urbanExample: 'Mapping neighborhood aerial imagery shows where low tree canopy cover leaves school routes exposed, guiding where planting rows of Mediterranean shade trees can build continuous cover over the years needed for trees to mature.',
            gameRelevance: 'Modeled through the 2016 → 2026 maturation lag: saplings planted in 2016 give minimal cooling (-4 localHeat), then grow into mature canopy trees in 2026 (-14 localHeat, +2 stormwater retention).',
            sources: [
                {
                    title: 'i-Tree Canopy (Aerial Tree Canopy & Land Cover Estimation)',
                    org: 'USDA Forest Service & i-Tree Cooperative',
                    url: 'https://canopy.itreetools.org/'
                },
                {
                    title: 'Scale-dependent interactions between tree canopy cover and impervious surfaces reduce daytime urban heat during summer',
                    org: 'Ziter, C. D., Pedersen, E. J., Kucharik, C. J., & Turner, M. G. (PNAS)',
                    year: '2019',
                    url: 'https://doi.org/10.1073/pnas.1817561116'
                }
            ]
        },
        tr: {
            term: 'Kentsel Ağaç Örtüsü',
            definition: 'Bir şehirdeki ağaç tepelerinin, dallarının ve yapraklarının oluşturduğu üst bitki örtüsü (kanopi) tabakasıdır. Ağaç örtüsü oranı olarak ölçüldüğünde, yukarıdan bakıldığında arazi alanının ne kadarlık bölümünün ağaç taçlarıyla kaplı olduğunu ifade eder.',
            simpleExplanation: 'Kentsel ağaç örtüsünü şehrin üstteki yapraklı çatısı gibi düşünebilirsiniz: güneş açısına ve saate göre yerde sürekli yer değiştiren anlık gölgeden farklı olarak, ağaç örtüsü ölçümü hava görüntüsünde mahalle alanının yüzde kaçının ağaç taçlarıyla kaplı olduğunu gösterir. Tek bir fidan çok az alan kaplarken, bağlantılı yetişkin ağaçlar serin yürüyüş koridorları kurar ve yağışı yavaşlatır.',
            urbanExample: 'Hava görüntüleriyle mahalle haritasını çıkarmak ağaç örtüsünün yetersiz olduğu okul yollarını ortaya koyar; dikilen gölge ağaçlarının kesintisiz örtü oluşturması ise büyüme için yıllar gerektirir.',
            gameRelevance: 'Oyunda 2016 → 2026 büyüme gecikmesiyle modellenir: 2016\'da dikilen fidanlar sınırlı serinleme (-4 yerel ısı) sağlar, 2026\'da ise yetişkin gölge ağaçlarına dönüşerek (-14 yerel ısı, +2 yağmur tutma) güçlenir.',
            sources: [
                {
                    title: 'i-Tree Canopy (Aerial Tree Canopy & Land Cover Estimation)',
                    org: 'ABD Orman Hizmetleri (USDA Forest Service) & i-Tree',
                    url: 'https://canopy.itreetools.org/'
                },
                {
                    title: 'Scale-dependent interactions between tree canopy cover and impervious surfaces reduce daytime urban heat during summer',
                    org: 'Ziter, C. D., Pedersen, E. J., Kucharik, C. J., & Turner, M. G. (PNAS)',
                    year: '2019',
                    url: 'https://doi.org/10.1073/pnas.1817561116'
                }
            ]
        }
    },
    {
        id: 'albedo',
        icon: '☀️',
        relatedCards: [],
        en: {
            term: 'Albedo',
            definition: 'A dimensionless measure of how strongly a surface reflects incoming solar radiation, ranging from 0 (no reflection, full absorption) to 1 (complete solar reflection).',
            simpleExplanation: 'Dark asphalt roads and dark solar panels have a low albedo, meaning they absorb most sunlight; bright white roofs have a high albedo, bouncing sunlight away. Albedo is distinct from thermal emittance—which measures how efficiently a warm surface sheds the infrared heat it did absorb.',
            urbanExample: 'Dark freshly paved asphalt warms rapidly in midday sun, while higher-albedo cool membranes and light pavements stay cooler under the same sunshine (though reflected glare onto nearby glass walls and pedestrian comfort must still be managed).',
            gameRelevance: 'Helps explain why dark impervious districts heat up faster and why low-albedo Rooftop Solar panels generate clean power without cooling the outdoor daytime air above roofs.',
            sources: [
                {
                    title: 'Using Cool Roofs to Reduce Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-cool-roofs-reduce-heat-islands'
                }
            ]
        },
        tr: {
            term: 'Albedo (Yansıtıcılık)',
            definition: 'Bir yüzeyin üzerine düşen güneş ışınımını ne ölçüde yansıttığını gösteren boyutsuz ölçüdür; 0 (hiç yansıtmama, tam emilim) ile 1 (tam güneş yansıtma) arasında değişir.',
            simpleExplanation: 'Koyu asfalt yollar ve koyu güneş panelleri düşük albedoya sahiptir, yani güneş ışığının çoğunu emer; açık beyaz çatılar ise yüksek albedoyla güneş ışığını geri yansıtır. Albedo, sıcak bir yüzeyin emdiği ısıyı kızılötesi olarak dışarı yayma verimini ölçen ısıl yayıcılıktan (termal emisyon) farklı bir özelliktir.',
            urbanExample: 'Yeni serilmiş koyu asfalt öğle güneşinde hızla ısınırken, daha yüksek albedolu serin kaplamalar aynı güneş altında daha serin kalır (ancak yakındaki cam cephelere yansıyan kamaşma ve yaya konforu ayrıca gözetilmelidir).',
            gameRelevance: 'Koyu geçirimsiz mahallelerin neden daha çabuk ısındığını ve düşük albedolu Çatı Güneş Panellerinin temiz elektrik üretmesine karşın çatı üzerindeki gündüz dış havasını neden soğutmadığını açıklar.',
            sources: [
                {
                    title: 'Using Cool Roofs to Reduce Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-cool-roofs-reduce-heat-islands'
                }
            ]
        }
    },
    {
        id: 'thermal_mass',
        icon: '🧱',
        relatedCards: ['urban_heat_island'],
        en: {
            term: 'Thermal Mass',
            definition: 'A material\'s capacity to absorb, store, and slowly release heat energy—determined largely by its density and specific heat capacity.',
            simpleExplanation: 'Heavy concrete, brick, stone, and asphalt act like heat batteries, not insulation: whereas thermal insulation slows heat passing through a wall, thermal mass stores large amounts of heat inside the material. Inside shaded buildings this can smooth indoor temperature swings, but outdoors in unshaded dense districts, stored daytime heat radiates back all night and strengthens heat islands.',
            urbanExample: 'Unshaded concrete walls and dark asphalt bake in hot afternoon sun and continue radiating stored warmth at midnight, slowing nighttime cooling in narrow streets without greenery or ventilation.',
            gameRelevance: 'Explains the Urban Heat Island nighttime penalty in the simulation: unadapted high-UHI districts lose far less temperature at night than vegetated districts with lower impervious surface heat storage.',
            sources: [
                {
                    title: 'What Are Heat Islands?',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/what-are-heat-islands'
                }
            ]
        },
        tr: {
            term: 'Isıl Kütle',
            definition: 'Yoğun ve ağır bir malzemenin (ısı depolama kapasitesi sayesinde) ısı enerjisini emme, içinde tutma ve zamanla yavaşça geri salma özelliğidir.',
            simpleExplanation: 'Kalın beton, tuğla, taş ve asfalt birer ısı pili gibi davranır ve ısı yalıtımıyla aynı şey değildir: ısı yalıtımı ısının duvardan geçişini yavaşlatırken, ısıl kütle ısıyı kendi içinde depolar. Gölgelenmiş binaların içinde sıcaklık dalgalanmalarını yumuşatabilse de dışarıdaki gölgesiz yoğun sokaklarda gündüz biriken ısı gece boyunca geri yayılarak ısı adasını sürdürür.',
            urbanExample: 'Gölgesiz beton duvarlar ve koyu asfalt öğleden sonra güneşinde ısınır ve gece yarısı bile depoladığı ısıyı dışarı yayarak yeşillik veya hava akımı olmayan dar sokakların serinlemesini yavaşlatır.',
            gameRelevance: 'Simülasyondaki Kentsel Isı Adası gece etkisini açıklar: uyum sağlanmamış yüksek ısı adalı bölgeler, yeşil ve geçirgen yüzeyli bölgelere kıyasla gece çok daha az serinler.',
            sources: [
                {
                    title: 'What Are Heat Islands?',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/what-are-heat-islands'
                }
            ]
        }
    },
    {
        id: 'climate_adaptation',
        icon: '🛡️',
        relatedCards: ['adaptation_equity'],
        en: {
            term: 'Climate Adaptation',
            definition: 'Adjusting cities, infrastructure, ecosystems, and daily practices to actual or expected climate hazards in order to reduce harm and protect people.',
            simpleExplanation: 'Adaptation means adjusting cities so people stay safer when heatwaves, droughts, or flash floods strike. Unlike climate mitigation, adaptation alone does not cut global greenhouse gas emissions, so cities need both strategies together.',
            urbanExample: 'Planting shade along school walks, building flood-absorbing streets, and installing rainwater storage cisterns are adaptation steps that protect residents even if global heatwaves remain severe.',
            gameRelevance: 'Central to 2016 planning and 2026 Recovery Mode: saplings, awnings, green roofs, permeable pavement, and water systems adapt the district before and after crises.',
            sources: [
                {
                    title: 'Mitigation and Adaptation',
                    org: 'NASA Science',
                    url: 'https://science.nasa.gov/climate-change/adaptation-mitigation/'
                }
            ]
        },
        tr: {
            term: 'İklim Uyumu (Adaptasyon)',
            definition: 'Zararı azaltmak ve insanları korumak amacıyla şehirleri, altyapıyı, ekosistemleri ve günlük yaşamı gerçekleşen veya beklenen iklim tehlikelerine uyarlama sürecidir.',
            simpleExplanation: 'Uyum; sıcak hava dalgaları, kuraklıklar veya ani seller vurduğunda insanların daha güvende kalması için şehirleri hazırlamaktır. İklim değişikliğinin azaltılmasından farklı olarak uyum tek başına küresel sera gazı salımlarını düşürmez; bu nedenle şehirlerin iki stratejiye birlikte ihtiyacı vardır.',
            urbanExample: 'Okul yollarına gölge ağaçları dikmek, sel suyunu emen sokaklar yapmak ve yağmur suyu depoları kurmak, şiddetli sıcak hava dalgaları sürse bile sakinleri koruyan uyum adımlarıdır.',
            gameRelevance: '2016 planlamasının ve 2026 Toparlanma Modunun temelidir: fidanlar, tenteler, yeşil çatılar, geçirgen zemin ve su sistemleri krizlere karşı ilçeyi uyarlar.',
            sources: [
                {
                    title: 'Mitigation and Adaptation',
                    org: 'NASA Science',
                    url: 'https://science.nasa.gov/climate-change/adaptation-mitigation/'
                }
            ]
        }
    },
    {
        id: 'climate_mitigation',
        icon: '⚡',
        relatedCards: ['solar_roofs', 'bike_lanes'],
        en: {
            term: 'Climate Mitigation',
            definition: 'Actions that reduce or prevent greenhouse gas emissions into the atmosphere—or enhance carbon sinks—so long-term global warming is limited.',
            simpleExplanation: 'While adaptation protects people from today\'s weather extremes, mitigation tackles the root cause of climate change by cutting greenhouse gas emissions through clean electricity, public transit, and cycling (though cutting emissions slows long-term warming rather than instantly cooling today\'s afternoon heat).',
            urbanExample: 'Generating clean rooftop solar electricity and shifting short car commutes onto safe bike lanes and electric buses lowers citywide greenhouse gas emissions year after year.',
            gameRelevance: 'Measured through Clean Energy and the relative Carbon Footprint score—built primarily by Rooftop Solar, Bike Lanes, and Bus Stops alongside building insulation from Green Roof Gardens.',
            sources: [
                {
                    title: 'Mitigation and Adaptation',
                    org: 'NASA Science',
                    url: 'https://science.nasa.gov/climate-change/adaptation-mitigation/'
                }
            ]
        },
        tr: {
            term: 'İklim Değişikliğinin Azaltılması (Mitigasyon)',
            definition: 'Uzun vadeli küresel ısınmayı sınırlamak için atmosfere sera gazı salımını azaltan, önleyen veya karbon yutaklarını güçlendiren insan eylemleridir.',
            simpleExplanation: 'Uyum insanları bugünkü aşırı hava olaylarından korurken, azaltım fosil yakıtlardan temiz elektriğe, toplu taşımaya ve bisiklete geçerek iklim değişikliğinin temel nedenini hedefler (etkisi yarınki bir sıcak dalgayı anında soğutmaktan ziyade uzun vadeli küresel ısınmayı sınırlar).',
            urbanExample: 'Çatılarda temiz güneş elektriği üretmek ve kısa araç yolculuklarını güvenli bisiklet şeritleri ile toplu taşımaya kaydırmak şehir genelindeki sera gazı salımını azaltır.',
            gameRelevance: 'Temiz Enerji ve göreceli Karbon Ayak İzi puanlarıyla izlenir; başlıca Çatı Güneş Panelleri, Bisiklet Yolları, Otobüs Durakları ve Yeşil Çatıların yalıtım tasarrufuyla iyileşir.',
            sources: [
                {
                    title: 'Mitigation and Adaptation',
                    org: 'NASA Science',
                    url: 'https://science.nasa.gov/climate-change/adaptation-mitigation/'
                }
            ]
        }
    },
    {
        id: 'water_security',
        icon: '💧',
        relatedCards: ['stormwater_vs_supply', 'rainwater_harvesting'],
        en: {
            term: 'Water Security',
            definition: 'The reliable availability of acceptable quantities and quality of water for health, livelihoods, ecosystems, and production—paired with an acceptable level of water-related risks like droughts and floods.',
            simpleExplanation: 'Real water security covers two connected jobs: making sure people have enough safe water during dry months, and preventing intense storms from flooding streets or polluting rivers.',
            urbanExample: 'A water-secure city fixes leaky pipes and stores roof rain for dry summers while preserving permeable parks and streets so winter downpours do not trigger flash floods.',
            gameRelevance: 'Game Disclaimer: The in-game Water Security score (0–100) is a simplified composite water-resilience AND stormwater-retention index—not a direct drinking-water supply gauge. Green roofs and mature trees add stormwater points, while water-using Cooling Fountains subtract points.',
            sources: [
                {
                    title: 'Water Security and the Global Water Agenda',
                    org: 'UN-Water Task Force on Water Security',
                    year: '2013',
                    url: 'https://www.unwater.org/publications/water-security-and-the-global-water-agenda-a-un-water-analytical-brief'
                }
            ]
        },
        tr: {
            term: 'Su Güvenliği',
            definition: 'Sağlık, geçim kaynakları, ekosistemler ve üretim için yeterli miktar ve kalitede suya güvenilir erişimin sağlanması ve kuraklık ile sel gibi su kaynaklı risklerin kabul edilebilir düzeyde tutulmasıdır.',
            simpleExplanation: 'Gerçek su güvenliği iki bağlantılı görevi kapsar: kurak aylarda insanların yeterli temiz suya sahip olmasını sağlamak ve şiddetli yağışların sokakları basmasını önlemek.',
            urbanExample: 'Su açısından güvenli bir şehir şebeke kaçaklarını azaltıp yaz kuraklığı için yağmur suyu depolarken, sağanakların ani sele dönüşmemesi için geçirgen park ve sokakları korur.',
            gameRelevance: 'Oyun Notu: Oyundaki Su Güvenliği puanı (0–100) doğrudan içme suyu ölçümü değil; kuraklık hazırlığı İLE yağmur suyu tutmayı birleştiren sadeleştirilmiş bir endekstir. Yeşil çatılar ve yetişkin ağaçlar yağmur tutma puanı ekler; su tüketen Serinletici Çeşmeler ise puanı düşürür.',
            sources: [
                {
                    title: 'Water Security and the Global Water Agenda',
                    org: 'UN-Water Su Güvenliği Görev Gücü',
                    year: '2013',
                    url: 'https://www.unwater.org/publications/water-security-and-the-global-water-agenda-a-un-water-analytical-brief'
                }
            ]
        }
    },
    {
        id: 'biodiversity',
        icon: '🦋',
        relatedCards: [],
        en: {
            term: 'Biodiversity',
            definition: 'The variety and variability among living organisms across ecosystems, species, and genetic levels—including urban trees, native shrubs, pollinators, soil microbes, and birds.',
            simpleExplanation: 'Simply planting more trees of one identical species does not create strong biodiversity. True biodiversity combines varied native plants, soil life, insects, and birds across connected habitats so urban nature can withstand pests, drought, and heatwaves.',
            urbanExample: 'Replacing monotonous concrete medians with layered native trees, drought-tolerant groundcover, and rain-fed flowering beds supports pollinators and keeps urban greenery healthier during dry spells.',
            gameRelevance: 'Not tracked as a separate numeric dashboard meter in the game, though combining urban trees, Green Roof Gardens, and Drought-Resistant Greens reflects the real-world value of diverse urban greenery across neighborhoods.',
            sources: [
                {
                    title: 'EnviroAtlas Benefit Category: Biodiversity Conservation',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/enviroatlas/enviroatlas-benefit-category-biodiversity-conservation'
                }
            ]
        },
        tr: {
            term: 'Biyoçeşitlilik',
            definition: 'Ekosistemler, türler ve genetik düzeydeki canlı çeşitliliği ve değişkenliğidir; kentlerdeki ağaçları, yerel çalıları, tozlayıcı böcekleri, toprak canlılarını ve kuşları da kapsar.',
            simpleExplanation: 'Sadece tek bir aynı türden çok sayıda ağaç dikmek güçlü bir biyoçeşitlilik yaratmaz. Gerçek biyoçeşitlilik, zararlılara, kuraklığa ve sıcak dalgalara dayanabilmesi için bağlantılı yaşam alanlarında farklı yerel bitkileri, toprak canlılarını, böcekleri ve kuşları bir arada barındırır.',
            urbanExample: 'Tekdüze beton refüjler yerine çok katmanlı yerel ağaçlar, kurakçıl yer örtücüler ve yağmur suyuyla beslenen çiçekli alanlar kurmak tozlayıcıları destekler ve kuraklıkta bitki sağlığını korur.',
            gameRelevance: 'Oyunda ayrı bir sayısal gösterge olarak yer almaz; ancak kent ağaçları, Yeşil Çatı Bahçeleri ve Kuraklığa Dayanıklı Yeşil öğelerini birlikte kurmak mahallelerde çeşitlendirilmiş bitki örtüsünün önemini yansıtır.',
            sources: [
                {
                    title: 'EnviroAtlas Benefit Category: Biodiversity Conservation',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/enviroatlas/enviroatlas-benefit-category-biodiversity-conservation'
                }
            ]
        }
    },
    {
        id: 'carbon_footprint',
        icon: '👣',
        relatedCards: ['solar_roofs', 'bike_lanes', 'public_transport'],
        en: {
            term: 'Carbon Footprint',
            definition: 'An accounting estimate of the total greenhouse gases—usually expressed in carbon dioxide equivalents (CO₂e)—generated directly and indirectly by a specific household, product, organization, or city.',
            simpleExplanation: 'Whereas total greenhouse gas emissions describe all heat-trapping gases entering the atmosphere globally, a carbon footprint assigns the direct and indirect emissions caused by specific daily choices—such as home electricity, car fuel, and waste—to a household or city so high-impact sources can be targeted.',
            urbanExample: 'Installing rooftop solar panels and shifting daily 3-km errands from cars to safe bike lanes cuts recurring annual emissions far more effectively than planting a few isolated street trees.',
            gameRelevance: 'Game Disclaimer: The dashboard\'s Carbon Footprint indicator (0–100, lower is better) is a relative educational comparison score—NOT measured tonnes of CO₂e or a full life-cycle assessment (LCA) of construction materials.',
            sources: [
                {
                    title: 'Carbon Footprint Calculator (Household Emissions)',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/ghgemissions/carbon-footprint-calculator'
                },
                {
                    title: 'Corporate Accounting and Reporting Standard (Organizations)',
                    org: 'GHG Protocol (WRI & WBCSD)',
                    url: 'https://ghgprotocol.org/corporate-standard'
                },
                {
                    title: 'Product Life Cycle Accounting and Reporting Standard (Products)',
                    org: 'GHG Protocol (WRI & WBCSD)',
                    url: 'https://ghgprotocol.org/product-standard'
                },
                {
                    title: 'GHG Protocol for Cities (City-Scale Inventories)',
                    org: 'GHG Protocol (WRI & WBCSD)',
                    url: 'https://ghgprotocol.org/ghg-protocol-cities'
                }
            ]
        },
        tr: {
            term: 'Karbon Ayak İzi',
            definition: 'Belirli bir hane, ürün, kurum veya şehir tarafından doğrudan ve dolaylı olarak oluşturulan toplam sera gazı miktarının genellikle karbondioksit eşdeğeri (CO₂e) cinsinden hesaplanan ölçüsüdür.',
            simpleExplanation: 'Genel sera gazı salımları atmosfere karışan tüm ısı tutucu gazları ifade ederken, karbon ayak izi ev elektriği, araç yakıtı ve atıklar gibi günlük seçimlerin yol açtığı doğrudan ve dolaylı salımları belirli bir haneye veya şehre atfederek en yüksek etkili kaynakları görmemizi sağlar.',
            urbanExample: 'Çatılara güneş panelleri kurmak ve günlük 3 km\'lik yolculukları arabadan güvenli bisiklet şeritlerine kaydırmak, birkaç tekil ağaç dikmekten çok daha büyük yıllık emisyon düşüşü sağlar.',
            gameRelevance: 'Oyun Notu: İklim Panelindeki Karbon Ayak İzi göstergesi (0–100, düşük olması iyidir) ölçülü ton CO₂e veya inşaat malzemelerinin tam yaşam döngüsü analizi değil, göreceli bir eğitim karşılaştırma puanıdır.',
            sources: [
                {
                    title: 'Carbon Footprint Calculator (Household Emissions)',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/ghgemissions/carbon-footprint-calculator'
                },
                {
                    title: 'Corporate Accounting and Reporting Standard (Organizations)',
                    org: 'GHG Protocol (WRI & WBCSD)',
                    url: 'https://ghgprotocol.org/corporate-standard'
                },
                {
                    title: 'Product Life Cycle Accounting and Reporting Standard (Products)',
                    org: 'GHG Protocol (WRI & WBCSD)',
                    url: 'https://ghgprotocol.org/product-standard'
                },
                {
                    title: 'GHG Protocol for Cities (City-Scale Inventories)',
                    org: 'GHG Protocol (WRI & WBCSD)',
                    url: 'https://ghgprotocol.org/ghg-protocol-cities'
                }
            ]
        }
    },
    {
        id: 'climate_resilience',
        icon: '🏙️',
        relatedCards: ['adaptation_equity'],
        en: {
            term: 'Climate Resilience',
            definition: 'The ability of communities, cities, and systems exposed to climate hazards to resist, absorb, accommodate, adapt to, transform, and recover from hazard effects in a timely and efficient manner—including preserving and restoring essential structures and functions through risk management.',
            simpleExplanation: 'While climate adaptation focuses on adjusting infrastructure and practices for expected hazards, climate resilience describes the broader system ability to withstand and absorb a shock, recover quickly, and protect vulnerable residents—combining adaptation with risk preparedness, early warnings, health protection, and fair social support.',
            urbanExample: 'Before a summer heatwave arrives, a resilient city issues early alerts, opens accessible cooling centers connected by shaded transit, and ensures low-income blocks receive upgrades alongside wealthy districts.',
            gameRelevance: 'Reflected directly in the 6 Readiness criteria needed for 2026 Victory: low disaster damage, completed resident missions, safe Urban Heat Risk, Water Security, Clean Energy, and Baseline Wellbeing across all 9 neighborhoods.',
            sources: [
                {
                    title: 'Sendai Framework Terminology: Resilience',
                    org: 'United Nations Office for Disaster Risk Reduction (UNDRR)',
                    url: 'https://www.undrr.org/terminology/resilience'
                },
                {
                    title: 'Heat and health (Heat-Health Action Plans)',
                    org: 'World Health Organization (WHO)',
                    url: 'https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health'
                }
            ]
        },
        tr: {
            term: 'İklim Dayanıklılığı',
            definition: 'İklim tehlikelerine maruz kalan toplulukların, şehirlerin ve sistemlerin risk yönetimi yoluyla temel yapılarını ve işlevlerini koruyup onararak tehlike etkilerine karşı direnme, etkiyi emme, uyum sağlama, dönüşme ve zamanında etkin biçimde toparlanma kapasitesidir.',
            simpleExplanation: 'İklim uyumu beklenen tehlikelere göre altyapı ve uygulamaları uyarlamaya odaklanırken, iklim dayanıklılığı bir sistemin krize karşı koyma ve sarsıntıyı emme, hızla toparlanma ve kırılgan sakinleri koruma bütünüdür—uyum adımlarını risk hazırlığı, erken uyarı, sağlık önlemleri ve adil toplumsal destekle birleştirir.',
            urbanExample: 'Yaz sıcak hava dalgası gelmeden önce dayanıklı bir şehir erken uyarı yayımlar, gölgeli toplu taşımayla erişilen serinleme merkezlerini açar ve yatırımların tüm mahallelere eşit ulaşmasını sağlar.',
            gameRelevance: '2026 Zaferi için gereken 6 Hazırlık hedefinde doğrudan görülür: düşük ağır hasar, tamamlanmış sakin görevleri, güvenli Kentsel Isı Riski, Su Güvenliği, Temiz Enerji ve 9 mahallede korunan Temel Refah.',
            sources: [
                {
                    title: 'Sendai Framework Terminology: Resilience',
                    org: 'Birleşmiş Milletler Afet Riskini Azaltma Ofisi (UNDRR)',
                    url: 'https://www.undrr.org/terminology/resilience'
                },
                {
                    title: 'Heat and health (Heat-Health Action Plans)',
                    org: 'Dünya Sağlık Örgütü (WHO)',
                    url: 'https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health'
                }
            ]
        }
    }
];
