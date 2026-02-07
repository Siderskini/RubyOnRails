module Genetics
  class Breeder
    class << self
      def child_from_genes(gene1:, gene2:, species:, rng: Random.new)
        species_name = Flower.normalize_species(species)
        parent1 = Flower.find_by(species: species_name, gene: gene1)
        parent2 = Flower.find_by(species: species_name, gene: gene2)
        return nil if parent1.nil? || parent2.nil?

        gene = sample_child_gene(parent1, parent2, rng: rng)
        Flower.find_by(species: species_name, gene: gene)
      end

      def child_probabilities(parent1, parent2)
        raise ArgumentError, "Parents must be from the same species" unless parent1.species == parent2.species

        loci1 = split_gene_pairs(parent1.gene)
        loci2 = split_gene_pairs(parent2.gene)
        raise ArgumentError, "Gene lengths do not match" unless loci1.length == loci2.length

        combined = { "" => 1.0 }

        loci1.each_with_index do |pair1, index|
          pair_probabilities = pair_children_probabilities(pair1, loci2[index])
          next_combined = Hash.new(0.0)

          combined.each do |gene_prefix, probability|
            pair_probabilities.each do |pair_gene, pair_probability|
              next_combined["#{gene_prefix}#{pair_gene}"] += probability * pair_probability
            end
          end

          combined = next_combined
        end

        combined.map { |gene, probability| [ gene, probability ] }
      end

      def sample_child_gene(parent1, parent2, rng: Random.new)
        probabilities = child_probabilities(parent1, parent2)
        roll = rng.rand
        cumulative = 0.0

        probabilities.each do |gene, probability|
          cumulative += probability
          return gene if roll <= cumulative
        end

        probabilities.last&.first
      end

      def split_gene_pairs(gene)
        gene.to_s.chars.each_slice(2).map { |slice| normalize_pair(slice.join) }
      end

      def normalize_pair(gene_pair)
        return gene_pair if gene_pair.length < 2
        return gene_pair unless gene_pair[1] < gene_pair[0]

        "#{gene_pair[1]}#{gene_pair[0]}"
      end

      def pair_children_probabilities(pair1, pair2)
        pair1 = normalize_pair(pair1)
        pair2 = normalize_pair(pair2)
        counts = Hash.new(0.0)

        [ "#{pair1[0]}#{pair2[0]}", "#{pair1[0]}#{pair2[1]}", "#{pair1[1]}#{pair2[0]}", "#{pair1[1]}#{pair2[1]}" ].each do |gene_pair|
          counts[normalize_pair(gene_pair)] += 0.25
        end

        counts.map { |gene_pair, probability| [ gene_pair, probability ] }
      end
    end
  end
end
