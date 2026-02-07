class Flower < ApplicationRecord
  SPECIES = %w[Cosmos Hyacinth Lily Mums Pansy Rose Tulip Windflower].freeze

  validates :hex_id, :gene, :species, :color, presence: true
  validates :hex_id, uniqueness: { scope: :species }
  validates :gene, uniqueness: { scope: :species }

  scope :for_species, ->(species) { where(species: normalize_species(species)) }

  def self.normalize_species(species)
    token = species.to_s.strip
    SPECIES.find { |entry| entry.casecmp?(token) } || token
  end

  def self.image_key(species, color)
    color_key = color.to_s.downcase.sub(/\s*\(seed\)\s*$/, "").gsub(/\s+/, "")
    "#{color_key}#{species.to_s.downcase}"
  end

  def seed?
    color.to_s.downcase.include?("(seed)")
  end
end
