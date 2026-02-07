require "csv"

class FlowerImporter
  SPECIES_FILES = {
    "Cosmos" => "Cosmos.csv",
    "Hyacinth" => "Hyacinth.csv",
    "Lily" => "Lily.csv",
    "Mums" => "Mums.csv",
    "Pansy" => "Pansy.csv",
    "Rose" => "Rose.csv",
    "Tulip" => "Tulip.csv",
    "Windflower" => "Windflower.csv"
  }.freeze

  def self.import!(source_root: Rails.root.join("db", "seed_data"), reset: false)
    Flower.delete_all if reset
    upserted = 0

    SPECIES_FILES.each do |species, file_name|
      path = source_root.join(file_name)
      raise ArgumentError, "Missing seed file: #{path}" unless path.exist?

      CSV.foreach(path, headers: true) do |row|
        attributes = {
          species: species,
          hex_id: row["Hex"]&.strip,
          gene: row["Genotype"]&.strip,
          color: row["Color"]&.strip
        }

        next if attributes[:hex_id].blank? || attributes[:gene].blank? || attributes[:color].blank?

        flower = Flower.find_or_initialize_by(species: attributes[:species], hex_id: attributes[:hex_id])
        flower.assign_attributes(gene: attributes[:gene], color: attributes[:color])
        next unless flower.new_record? || flower.changed?

        flower.save!
        upserted += 1
      end
    end

    upserted
  end
end
