module Genetics
  class ParentAnalyzer
    class << self
      def parent_probabilities(target_flower)
        parents = possible_parents(target_flower)
        rows = []

        parents.each_with_index do |parent1, index|
          (index...parents.length).each do |pair_index|
            parent2 = parents[pair_index]
            probabilities = Genetics::Breeder.child_probabilities(parent1, parent2).to_h

            rows << {
              parent1_id: parent1.hex_id,
              parent1_gene: parent1.gene,
              parent1_color: parent1.color,
              parent2_id: parent2.hex_id,
              parent2_gene: parent2.gene,
              parent2_color: parent2.color,
              probas: probabilities[target_flower.gene] || 0.0
            }
          end
        end

        rows.sort_by { |row| -row[:probas] }
      end

      def possible_parents(target_flower)
        species_flowers = Flower.where(species: target_flower.species)
        species_flowers.select { |candidate| parent_candidate?(candidate, target_flower) }
      end

      def parent_candidate?(candidate, target_flower)
        candidate_pairs = Genetics::Breeder.split_gene_pairs(candidate.gene)
        target_pairs = Genetics::Breeder.split_gene_pairs(target_flower.gene)
        return false unless candidate_pairs.length == target_pairs.length

        candidate_pairs.each_with_index.all? do |candidate_pair, index|
          target_pair = target_pairs[index]
          candidate_pair[0] == target_pair[0] || candidate_pair[1] == target_pair[1]
        end
      end
    end
  end
end
